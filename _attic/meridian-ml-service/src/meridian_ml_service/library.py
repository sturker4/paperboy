from __future__ import annotations

from functools import lru_cache
from typing import Optional

import numpy as np
import torch
from transformers import AutoModel, AutoTokenizer

from .config import settings
from .embeddings import ModelComponents, compute_embeddings, load_embedding_model


def _select_device(preferred_device: Optional[str] = None) -> torch.device:
    """Selects a torch device.

    If ``preferred_device`` is provided (e.g. "cpu" or "cuda"), it is used
    when available. Otherwise, it defaults to "cuda" when available, falling
    back to "cpu".
    """
    if preferred_device is not None:
        return torch.device(preferred_device)
    return torch.device("cuda" if torch.cuda.is_available() else "cpu")


@lru_cache(maxsize=2)
def load_model_components_for(
    model_name: str, preferred_device: Optional[str] = None
) -> ModelComponents:
    """Loads tokenizer and model for a given ``model_name``.

    This is a parameterized loader that complements ``load_embedding_model``
    which uses the default configured model in ``settings``. Use this when you
    need to load a different model name while still leveraging shared logic.

    The result is memoized by (model_name, preferred_device) to avoid
    re-initialization overhead in repeated calls.
    """
    device = _select_device(preferred_device)

    tokenizer = AutoTokenizer.from_pretrained(
        model_name, local_files_only=False, trust_remote_code=True
    )
    model = AutoModel.from_pretrained(
        model_name, local_files_only=False, trust_remote_code=True
    )
    model.to(device)
    model.eval()
    return tokenizer, model, device


def embed_texts(
    texts: list[str],
    *,
    model_name: Optional[str] = None,
    batch_size: int = 32,
    normalize: bool = True,
    e5_prefix: Optional[str] = None,
    preferred_device: Optional[str] = None,
) -> np.ndarray:
    """Compute embeddings for a list of texts.

    - ``model_name``: when ``None``, uses the default configured model from
      environment (``settings.embedding_model_name``). Otherwise, loads the
      specified model on demand and caches it.
    - ``preferred_device``: set to "cpu" or "cuda" to force a device. When
      ``None``, the device is selected automatically.
    - ``e5_prefix``: if you use an E5-style model, pass a prefix like
      "query: " or "passage: " to prepend to every text.
    """
    if model_name is None or model_name == settings.embedding_model_name:
        model_components: ModelComponents = load_embedding_model()
    else:
        model_components = load_model_components_for(model_name, preferred_device)

    return compute_embeddings(
        texts=texts,
        model_components=model_components,
        batch_size=batch_size,
        normalize=normalize,
        e5_prefix=e5_prefix,
    )


class MeridianEmbedder:
    """Convenient reusable embedder instance.

    Keeps the tokenizer/model/device in memory for repeated calls.
    Useful when embedding many batches in the same process.
    """

    def __init__(
        self,
        model_name: Optional[str] = None,
        *,
        batch_size: int = 32,
        normalize: bool = True,
        e5_prefix: Optional[str] = None,
        preferred_device: Optional[str] = None,
    ) -> None:
        self.model_name = model_name or settings.embedding_model_name
        self.batch_size = batch_size
        self.normalize = normalize
        self.e5_prefix = e5_prefix
        self.preferred_device = preferred_device

        if self.model_name == settings.embedding_model_name:
            self.model_components = load_embedding_model()
        else:
            self.model_components = load_model_components_for(
                self.model_name, self.preferred_device
            )

    def embed(self, texts: list[str]) -> np.ndarray:
        """Embeds the provided ``texts`` using the configured model."""
        return compute_embeddings(
            texts=texts,
            model_components=self.model_components,
            batch_size=self.batch_size,
            normalize=self.normalize,
            e5_prefix=self.e5_prefix,
        )


