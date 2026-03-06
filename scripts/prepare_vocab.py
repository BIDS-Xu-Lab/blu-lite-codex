#!/usr/bin/env python3
"""
Build SNOMEDCT_US.tsv, LNC.tsv, ICD10CM.tsv from cui_sab_terms.tsv.

Usage:
  python scripts/prepare_vocab.py --input cui_sab_terms.tsv --output public/data/vocab
"""

from __future__ import annotations

import argparse
from pathlib import Path

import pandas as pd


MAP = {
    "SNOMEDCT_US": "SNOMEDCT_US",
    "LNC": "LNC",
    "ICD10CM": "ICD10CM",
}


def build_one(df: pd.DataFrame, sab: str) -> pd.DataFrame:
    sub = df[df["SAB"] == sab].copy()
    out = pd.DataFrame(
        {
            "concept_id": sub["CUI"].astype(str),
            "terms": sub["Terms"].astype(str),
            "description": "",
        }
    )
    return out


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()

    in_path = Path(args.input)
    out_dir = Path(args.output)
    out_dir.mkdir(parents=True, exist_ok=True)

    df = pd.read_csv(in_path, sep="\t", dtype=str).fillna("")

    for vocab, sab in MAP.items():
      out_df = build_one(df, sab)
      out_df.to_csv(out_dir / f"{vocab}.tsv", sep="\t", index=False)
      print(f"Wrote {vocab}.tsv ({len(out_df):,} rows)")


if __name__ == "__main__":
    main()
