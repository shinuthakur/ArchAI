"""Render key CAD report pages for visual inspection."""

import sys
from pathlib import Path

import pymupdf


pdf = pymupdf.open(sys.argv[1])
output_dir = Path(sys.argv[2])
output_dir.mkdir(parents=True, exist_ok=True)
pages = sorted({0, 1, 2, 3, 4, 5, pdf.page_count - 1})
for index in pages:
    page = pdf[index]
    page.get_pixmap(matrix=pymupdf.Matrix(1.5, 1.5)).save(
        output_dir / f"page-{index + 1:02d}.png"
    )
    outside = [
        block["bbox"]
        for block in page.get_text("dict")["blocks"]
        if block["type"] == 0
        and (
            block["bbox"][0] < -1
            or block["bbox"][1] < -1
            or block["bbox"][2] > page.rect.width + 1
            or block["bbox"][3] > page.rect.height + 1
        )
    ]
    print(f"page {index + 1}: {page.rect.width:.0f}×{page.rect.height:.0f} pt, outside-page text blocks: {len(outside)}")