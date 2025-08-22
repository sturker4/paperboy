"""Meridian ML Service - reusable library exports.

This package can be used as a FastAPI service (see ``main.py``) or as a
lightweight embedding library. Import ``embed_texts`` for one-off calls or
use ``MeridianEmbedder`` for repeated embeddings.
"""

from .config import settings
from .library import MeridianEmbedder, embed_texts

__all__ = [
    "embed_texts",
    "MeridianEmbedder",
    "settings",
]


