"""Download SD-Turbo through file resolvers, without a repository-listing API call."""
import os
import re
import sys
import time
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent
# Required files for the published SD-Turbo pipeline (FP32 CPU weights).
FILES = (
    'model_index.json', 'scheduler/scheduler_config.json',
    'tokenizer/tokenizer_config.json', 'tokenizer/special_tokens_map.json',
    'tokenizer/vocab.json', 'tokenizer/merges.txt',
    'text_encoder/config.json', 'text_encoder/model.safetensors',
    'unet/config.json', 'unet/diffusion_pytorch_model.safetensors',
    'vae/config.json', 'vae/diffusion_pytorch_model.safetensors',
)


def load_settings():
    path = ROOT / '.env'
    if path.exists():
        for line in path.read_text(encoding='utf-8-sig').splitlines():
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                key, value = line.split('=', 1)
                os.environ.setdefault(key.strip(), value.strip().strip('\"').strip("'"))
    os.environ.setdefault('HF_HOME', str(ROOT / 'local-models' / 'hf-home'))


def retry_delay(headers, attempt):
    """Respect Retry-After (seconds/date) and Hugging Face's RateLimit reset."""
    headers = {k.lower(): v for k, v in headers.items()}
    waits = []
    value = headers.get('retry-after', '')
    try:
        waits.append(max(0, float(value)))
    except ValueError:
        try:
            date = parsedate_to_datetime(value)
            if date.tzinfo is None:
                date = date.replace(tzinfo=timezone.utc)
            waits.append(max(0, (date-datetime.now(timezone.utc)).total_seconds()))
        except (ValueError, TypeError):
            pass
    reset = re.search(r'(?:^|;)\s*t=(\d+)', headers.get('ratelimit', ''))
    if reset:
        waits.append(float(reset.group(1)))
    return max(waits) + 1 if waits else min(60 * 2**attempt, 300)


def download(download_file, sleep=time.sleep, anonymous=False):
    token = None if anonymous else (os.getenv('HF_TOKEN', '').strip() or None)
    if not token:
        print('No HF_TOKEN set. Public download enabled; a free read token can improve rate limits.', flush=True)
    for filename in FILES:
        print(f'Checking/downloading {filename}', flush=True)
        for attempt in range(3):
            try:
                download_file(repo_id='stabilityai/sd-turbo', filename=filename,
                              cache_dir=str(ROOT / 'local-models'), token=token or False)
                break
            except Exception as exc:
                response = getattr(exc, 'response', None)
                cause = exc
                # Older huggingface_hub wraps HTTP errors in LocalEntryNotFoundError.
                for _ in range(6):
                    if response is not None or cause.__cause__ is None:
                        break
                    cause = cause.__cause__
                    response = getattr(cause, 'response', None)
                status = getattr(response, 'status_code', None)
                if status in (401, 403):
                    raise RuntimeError('Hugging Face denied access. Check HF_TOKEN in Backend/.env; use a valid read token.') from None
                if status != 429:
                    detail = type(exc).__name__
                    if exc.__cause__:
                        detail += '/' + type(exc.__cause__).__name__
                    raise RuntimeError(f'Could not download {filename} ({detail}, HTTP {status or "unavailable"}). Check your connection, free disk space, and retry. Existing downloaded files will be reused.') from None
                delay = retry_delay(getattr(response, 'headers', {}), attempt)
                if attempt == 2 or delay > 600:
                    raise RuntimeError(f'Hugging Face still rate limits downloads. Wait at least {int(delay)+1} seconds, then retry. You can add a free read-access HF_TOKEN to Backend/.env. No paid inference credits are required.') from None
                print(f'Rate limited. Respecting server cooldown: {int(delay)+1} seconds before retry {attempt+1}/2.', flush=True)
                remaining = delay
                while remaining > 0:
                    chunk = min(30, remaining)
                    sleep(chunk)
                    remaining -= chunk
                    if remaining > 0:
                        print(f'Download cooldown: {int(remaining)+1} seconds remaining.', flush=True)
    print('SD-Turbo files downloaded. Restart Flask to use local generation.', flush=True)


def main():
    anonymous = '--anonymous' in sys.argv[1:]
    if anonymous:
        os.environ.setdefault('HF_HOME', str(ROOT / 'local-models' / 'hf-home'))
    else:
        load_settings()
    try:
        from huggingface_hub import hf_hub_download
        download(hf_hub_download, anonymous=anonymous)
    except ImportError:
        print('Install Backend/requirements-local.txt first.', file=sys.stderr)
        return 1
    except RuntimeError as exc:
        print(str(exc), file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print('Download stopped. Run setup again to resume.', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
