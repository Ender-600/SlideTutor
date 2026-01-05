"""
Document rendering: PPTX/PDF → PNG slides
"""

import os
import subprocess
import tempfile
import shutil
from pathlib import Path
from typing import List, Tuple


class RenderError(Exception):
    """Raised when rendering fails"""
    pass


def check_dependencies() -> Tuple[bool, List[str]]:
    """Check if required binaries are available"""
    missing = []
    
    # Check for libreoffice
    try:
        subprocess.run(
            ["libreoffice", "--version"],
            capture_output=True,
            check=True,
            timeout=5
        )
    except (subprocess.CalledProcessError, FileNotFoundError, subprocess.TimeoutExpired):
        missing.append("libreoffice")
    
    # Check for pdftoppm
    try:
        subprocess.run(
            ["pdftoppm", "-v"],
            capture_output=True,
            check=True,
            timeout=5
        )
    except (subprocess.CalledProcessError, FileNotFoundError, subprocess.TimeoutExpired):
        missing.append("pdftoppm (poppler-utils)")
    
    return len(missing) == 0, missing


def render_pptx_to_pdf(pptx_path: str, output_pdf: str) -> None:
    """Convert PPTX to PDF using LibreOffice headless"""
    output_dir = os.path.dirname(output_pdf)
    
    try:
        result = subprocess.run(
            [
                "libreoffice",
                "--headless",
                "--convert-to",
                "pdf",
                "--outdir",
                output_dir,
                pptx_path
            ],
            capture_output=True,
            text=True,
            timeout=60,
            check=True
        )
        
        # LibreOffice outputs with same name but .pdf extension
        expected_pdf = os.path.join(
            output_dir,
            os.path.splitext(os.path.basename(pptx_path))[0] + ".pdf"
        )
        
        if os.path.exists(expected_pdf) and expected_pdf != output_pdf:
            shutil.move(expected_pdf, output_pdf)
        
        if not os.path.exists(output_pdf):
            raise RenderError(f"PDF not created at {output_pdf}. Output: {result.stdout}")
            
    except subprocess.TimeoutExpired:
        raise RenderError("LibreOffice conversion timed out (60s)")
    except subprocess.CalledProcessError as e:
        raise RenderError(f"LibreOffice conversion failed: {e.stderr}")


def render_pdf_to_images(pdf_path: str, output_dir: str) -> List[str]:
    """Convert PDF pages to PNG images using pdftoppm"""
    os.makedirs(output_dir, exist_ok=True)
    
    # Generate images with prefix 'slide'
    prefix = os.path.join(output_dir, "slide")
    
    try:
        subprocess.run(
            [
                "pdftoppm",
                "-png",
                "-r",
                "150",  # 150 DPI for good quality
                pdf_path,
                prefix
            ],
            capture_output=True,
            text=True,
            timeout=120,
            check=True
        )
    except subprocess.TimeoutExpired:
        raise RenderError("PDF to image conversion timed out (120s)")
    except subprocess.CalledProcessError as e:
        raise RenderError(f"PDF to image conversion failed: {e.stderr}")
    
    # pdftoppm creates files like: slide-1.png, slide-2.png, etc.
    image_files = sorted(Path(output_dir).glob("slide-*.png"))
    
    if not image_files:
        raise RenderError(f"No images generated in {output_dir}")
    
    return [str(f) for f in image_files]


def render_deck(file_path: str, deck_id: str, storage_root: str = "./storage") -> Tuple[int, List[str]]:
    """
    Render uploaded deck to slide images.
    Returns: (slide_count, list_of_image_paths)
    """
    deck_dir = os.path.join(storage_root, deck_id)
    slides_dir = os.path.join(deck_dir, "slides")
    os.makedirs(slides_dir, exist_ok=True)
    
    file_ext = os.path.splitext(file_path)[1].lower()
    
    # Check dependencies first
    deps_ok, missing = check_dependencies()
    if not deps_ok:
        raise RenderError(
            f"Missing required dependencies: {', '.join(missing)}. "
            "Please install them (see README for instructions)."
        )
    
    if file_ext == ".pdf":
        # PDF: directly convert to images
        image_paths = render_pdf_to_images(file_path, slides_dir)
    elif file_ext in [".pptx", ".ppt"]:
        # PPTX: convert to PDF first, then to images
        temp_pdf = os.path.join(deck_dir, "temp.pdf")
        render_pptx_to_pdf(file_path, temp_pdf)
        image_paths = render_pdf_to_images(temp_pdf, slides_dir)
        # Clean up temp PDF
        if os.path.exists(temp_pdf):
            os.remove(temp_pdf)
    else:
        raise RenderError(f"Unsupported file type: {file_ext}")
    
    return len(image_paths), image_paths

