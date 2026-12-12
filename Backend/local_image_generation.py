"""CPU-only SD-Turbo. One in-process model and one generation at a time."""
import io
import os
import threading

from PIL import Image, ImageOps

_lock = threading.Lock()
_pipeline = None


def local_prompt(data, style, layout):
    seating = {
        'Theatre': 'individual theatre chair rows facing stage, open aisle, no banquet tables',
        'Round Table': 'round banquet tables with chairs and open aisles',
        'Dining': 'rectangular dining tables with chairs and open aisles',
        'U-Shape': 'U-shaped conference tables with open center',
        'Cocktail': 'standing cocktail high tables, open circulation',
    }[layout['seating']]
    camera = 'event decoration on the same outdoor ground, same viewpoint' if data.get('reference_image') else 'isometric architectural event venue'
    # Small CLIP models cannot interpret the hosted model's long coordinate JSON.
    palette = style['description'].split(';')[0]
    return f'{camera}, {seating}, {data["theme"]}, {palette}, soft lighting, realistic materials'


def generate_local(prompt, source):
    global _pipeline
    if not _lock.acquire(blocking=False):
        raise RuntimeError('Local generator is busy. Wait for the current image to finish.')
    try:
        model_dir = os.path.join(os.path.dirname(__file__), 'local-models')
        os.environ.setdefault('HF_HOME', os.path.join(model_dir, 'hf-home'))
        try:
            import torch
            from diffusers import AutoPipelineForImage2Image
        except ImportError as exc:
            raise RuntimeError('Local generator dependencies are missing. Run Backend/setup-local-generator.ps1, then restart Flask.') from exc
        if _pipeline is None:
            torch.set_num_threads(max(1, min(8, (os.cpu_count() or 4) // 2)))
            try:
                _pipeline = AutoPipelineForImage2Image.from_pretrained(
                    'stabilityai/sd-turbo', torch_dtype=torch.float32,
                    cache_dir=model_dir, use_safetensors=True, local_files_only=True,
                ).to('cpu')
                _pipeline.enable_attention_slicing()
                _pipeline.enable_vae_slicing()
            except Exception as exc:
                _pipeline = None
                raise RuntimeError('Could not load SD-Turbo. Run Backend/setup-local-generator.ps1 to download the model, then retry.') from exc
        image = Image.open(io.BytesIO(source)).convert('RGB')
        image = ImageOps.pad(image, (512, 512), color='#f6f3ec')
        # Keep the actual prompt within CLIP's token limit instead of dropping the seating rule.
        tokens = _pipeline.tokenizer(prompt, truncation=True, max_length=77)['input_ids']
        prompt = _pipeline.tokenizer.decode(tokens, skip_special_tokens=True)
        with torch.inference_mode():
            result = _pipeline(prompt=prompt, image=image, num_inference_steps=2,
                               strength=0.5, guidance_scale=0.0).images[0]
        output = io.BytesIO()
        result.save(output, format='PNG')
        return output.getvalue()
    finally:
        _lock.release()
