"""Accounts propagate within a company, with rollback and no duplicate IDs."""
from pathlib import Path
import os,sqlite3,tempfile,unittest
from unittest.mock import patch
from database import Database
from company_manager import CompanyManager


class CompanyAccountSharingTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(ignore_cleanup_errors=True);self.addCleanup(self.tmp.cleanup)
        self.folder=Path(self.tmp.name)
        self.master=Database(self.folder/'master.db');self.master.initialize('Synthetic-account-sharing!');self.addCleanup(self.master.release)
        with patch.dict(os.environ,{'SABER_FIRST_COMPANY':''}):self.manager=CompanyManager(self.master.path,pooled=True)
        self.company=self.manager.create_company({'name':'SYNTHETIC SHARED A','year':2024},self.master)
        self.manager.create_year(self.company['id'],2025,1)
        self.other=self.manager.create_company({'name':'SYNTHETIC ISOLATED B','year':2024},self.master)
        self.addCleanup(lambda:[d.release() for d in self.manager._cache.values()])
    def save(self,year=2024,code='621200091'):
        return self.manager.save_account_across_years(self.company['id'],year,
            {'code':code,'parent_code':'6212','name_en':'Synthetic shared account','name_ar':'حساب تجريبي مشترك','type':'expense'},1)
    def rows(self,year,code,company=None):
        db=self.manager.database((company or self.company)['id'],year)
        with db.connect() as c:return [dict(r) for r in c.execute('SELECT a.*,p.code parent_code FROM accounts a LEFT JOIN accounts p ON p.id=a.parent_id WHERE a.code=?',(code,))]
    def test_create_shares_exact_names_and_parent_codes_and_keeps_other_company_isolated(self):
        saved=self.save();self.assertEqual(saved['shared_years'],[2024,2025])
        for year in (2024,2025):
            row=self.rows(year,saved['code'])[0]
            self.assertEqual(row['name_en'],'Synthetic shared account');self.assertEqual(row['name_ar'],'حساب تجريبي مشترك')
            self.assertEqual(row['parent_code'],'6212')
        self.assertFalse(self.rows(2024,saved['code'],self.other))
    def test_existing_other_year_gives_year_and_does_not_create_a_duplicate(self):
        db=self.manager.database(self.company['id'],2025)
        db.save_account({'code':'621200091','name_en':'Already in2025','type':'expense','parent_code':'6212'},1)
        with self.assertRaisesRegex(ValueError,'2025.*Already in2025'):self.save()
        self.assertFalse(self.rows(2024,'621200091'))
        self.assertEqual(len(self.rows(2025,'621200091')),1)
    def test_automatic_number_uses_all_years(self):
        self.manager.database(self.company['id'],2025).save_account({'code':'621200099','name_en':'Highest other-year account','type':'expense','parent_code':'6212'},1)
        saved=self.save(code='6212')
        self.assertEqual(saved['code'],'621200100')
        self.assertEqual(len(self.rows(2025,'621200100')),1)
    def test_failed_second_year_write_rolls_back_first_year_and_audit(self):
        db=self.manager.database(self.company['id'],2025)
        with db.connect() as c:c.execute("CREATE TRIGGER synthetic_account_failure BEFORE INSERT ON accounts WHEN NEW.code='621200091' BEGIN SELECT RAISE(ABORT,'synthetic account interruption'); END")
        with self.assertRaisesRegex(sqlite3.IntegrityError,'synthetic account interruption'):self.save()
        for year in (2024,2025):self.assertFalse(self.rows(year,'621200091'))
    def test_new_year_creation_keeps_the_shared_account(self):
        self.save();self.manager.create_year(self.company['id'],2026,1)
        self.assertEqual(len(self.rows(2026,'621200091')),1)
    def test_http_creation_and_other_year_duplicate_note_respect_viewer_permission(self):
        import threading
        from http.server import ThreadingHTTPServer
        from server import ApiHandler
        from client import ApiClient
        handler=type('SharingSyntheticHandler',(ApiHandler,),dict(db=self.master,master_db=self.master,company_manager=self.manager))
        http=ThreadingHTTPServer(('127.0.0.1',0),handler)
        thread=threading.Thread(target=http.serve_forever,daemon=True);thread.start()
        self.addCleanup(http.server_close);self.addCleanup(http.shutdown)
        admin=ApiClient(f'http://127.0.0.1:{http.server_port}');self.addCleanup(admin.close)
        admin.login('admin','Synthetic-account-sharing!');admin.select_company_year(self.company['id'],2024)
        data={'code':'621200091','parent_code':'6212','name_en':'HTTP shared account','type':'expense'}
        saved=admin.save_account(data);self.assertEqual(saved['shared_years'],[2024,2025])
        self.assertEqual(len(self.rows(2025,'621200091')),1)
        self.manager.database(self.company['id'],2025).save_account({**data,'code':'621200099'},1)
        with self.assertRaisesRegex(RuntimeError,'2025'):admin.save_account({**data,'code':'621200099'})
        admin.save_user({'username':'shareviewer','password':'Synthetic-viewer-sharing!','role':'viewer'})
        viewer=ApiClient(admin.base_url);self.addCleanup(viewer.close)
        viewer.login('shareviewer','Synthetic-viewer-sharing!');viewer.select_company_year(self.company['id'],2024)
        with self.assertRaises(RuntimeError):viewer.save_account({**data,'code':'621200092'})
        self.assertFalse(self.rows(2024,'621200092'));self.assertFalse(self.rows(2025,'621200092'))


if __name__=='__main__':unittest.main()
