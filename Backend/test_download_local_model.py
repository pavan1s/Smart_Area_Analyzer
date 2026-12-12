import sys
import unittest
from unittest.mock import patch
from types import SimpleNamespace
sys.path.insert(0,'Backend')
from download_local_model import download, retry_delay

class DownloadTests(unittest.TestCase):
    def test_headers(self):
        self.assertEqual(retry_delay({'Retry-After':'45'},0),46)
        self.assertEqual(retry_delay({'RateLimit':'"resolvers";r=0;t=12'},0),13)
        self.assertEqual(retry_delay({},1),120)
    def test_resolver_download_and_retry(self):
        calls=[]
        error=Exception('limited')
        error.response=SimpleNamespace(status_code=429,headers={'Retry-After':'0'})
        def fake(**kwargs):
            calls.append(kwargs)
            if len(calls)==1: raise error
        with patch('download_local_model.FILES',('model_index.json',)), patch.dict('os.environ',{'HF_TOKEN':'test-token'}):
            waits=[]
            download(fake,sleep=waits.append)
            self.assertEqual(len(calls),2)
            self.assertEqual(calls[-1]['token'],'test-token')
            self.assertEqual(waits,[1])
    def test_large_cooldown_stops_without_hammering(self):
        error=Exception('limited')
        error.response=SimpleNamespace(status_code=429,headers={'Retry-After':'900'})
        def fake(**kwargs): raise error
        with patch('download_local_model.FILES',('model_index.json',)):
            with self.assertRaisesRegex(RuntimeError,'rate limits'):
                download(fake,sleep=lambda n:self.fail('Should not sleep'))
    def test_anonymous_never_sends_token(self):
        with patch('download_local_model.FILES',('model_index.json',)), patch.dict('os.environ',{'HF_TOKEN':'secret'}):
            calls=[]
            download(lambda **kwargs:calls.append(kwargs),anonymous=True)
            self.assertIs(calls[0]['token'],False)
    def test_wrapped_rate_limit_is_retried(self):
        cause=Exception('limited')
        cause.response=SimpleNamespace(status_code=429,headers={'Retry-After':'0'})
        outer=Exception('no cache')
        outer.__cause__=cause
        attempts=[]
        def fake(**kwargs):
            attempts.append(kwargs)
            if len(attempts)==1: raise outer
        with patch('download_local_model.FILES',('model_index.json',)):
            download(fake,sleep=lambda _:None,anonymous=True)
        self.assertEqual(len(attempts),2)

if __name__=='__main__': unittest.main()
