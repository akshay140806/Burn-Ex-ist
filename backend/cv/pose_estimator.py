"""
TASK-3.5 — MediaPipe Pose inference wrapper.

Uses the new MediaPipe Task API (PoseLandmarker) for compatibility with mediapipe >= 0.10.30.
Initialises PoseLandmarker ONCE at module load (not per-frame).
Accepts JPEG bytes or a numpy array, returns 33 Landmark objects.
"""

from __future__ import annotations

import io
import os
from dataclasses import dataclass

import cv2
import mediapipe as mp
import numpy as np

# ---------------------------------------------------------------------------
# Module-level singleton — one PoseLandmarker for the lifetime of the process
# ---------------------------------------------------------------------------
_MODEL_PATH = os.path.join(os.path.dirname(__file__), "pose_landmarker.task")

_pose_landmarker = mp.tasks.vision.PoseLandmarker.create_from_options(
    mp.tasks.vision.PoseLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=_MODEL_PATH),
        running_mode=mp.tasks.vision.RunningMode.VIDEO,
        num_poses=1,
        min_pose_detection_confidence=0.5,
        min_tracking_confidence=0.5,
    )
)

_frame_idx = 0


@dataclass
class Landmark:
    """Single pose landmark with normalised coordinates."""
    id: int
    x: float
    y: float
    z: float
    visibility: float


def estimate_pose(frame: np.ndarray | bytes) -> list[Landmark]:
    """
    Run MediaPipe Pose on a single frame.

    Args:
        frame: Either a numpy array (H, W, 3) BGR/RGB uint8,
               or raw JPEG bytes.

    Returns:
        List of 33 Landmark objects. Returns an empty list if pose
        detection fails or no person is found.
    """
    global _frame_idx

    # Decode JPEG bytes to numpy if needed
    if isinstance(frame, (bytes, bytearray)):
        arr = np.frombuffer(frame, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is None:
            return []
    else:
        img = frame

    if img is None or img.size == 0:
        return []

    # MediaPipe Task API expects RGB
    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)

    timestamp_ms = _frame_idx * 33  # ~30fps
    _frame_idx += 1

    result = _pose_landmarker.detect_for_video(mp_image, timestamp_ms)

    if not result.pose_landmarks:
        return []

    landmarks: list[Landmark] = []
    for idx, lm in enumerate(result.pose_landmarks[0]):
        landmarks.append(
            Landmark(
                id=idx,
                x=float(lm.x),
                y=float(lm.y),
                z=float(lm.z),
                visibility=float(lm.visibility),
            )
        )

    return landmarks
