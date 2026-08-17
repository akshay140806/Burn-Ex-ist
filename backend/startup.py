"""
TASK-12.3 -- Startup model-loading validation.

Registered as a FastAPI lifespan startup handler.
Loads MediaPipe Pose and the exercise classifier at startup.
If either fails, logs a fatal error and exits with code 1.

Design ref: sec 7.1. REQs: REQ-10.3.
"""
from __future__ import annotations

import logging
import sys
from pathlib import Path

logger = logging.getLogger(__name__)

_CLASSIFIER_PATH = Path(__file__).resolve().parent.parent / "models" / "exercise_classifier.pkl"


def validate_models() -> None:
    """
    Load MediaPipe Pose and the Random Forest classifier.
    Exits the process with sys.exit(1) if either cannot be loaded.
    """
    # --- MediaPipe Pose ---
    try:
        import os
        import mediapipe as mp
        model_path = os.path.join(os.path.dirname(__file__), "cv", "pose_landmarker.task")
        pose_landmarker = mp.tasks.vision.PoseLandmarker.create_from_options(
            mp.tasks.vision.PoseLandmarkerOptions(
                base_options=mp.tasks.BaseOptions(model_asset_path=model_path),
                running_mode=mp.tasks.vision.RunningMode.VIDEO,
                num_poses=1,
                min_pose_detection_confidence=0.5,
                min_tracking_confidence=0.5,
            )
        )
        pose_landmarker.close()
        logger.info("Startup check: MediaPipe Pose loaded OK.")
    except Exception as exc:
        logger.critical("FATAL: MediaPipe Pose failed to load: %s", exc)
        sys.exit(1)

    # --- Exercise classifier ---
    try:
        import joblib
        if not _CLASSIFIER_PATH.exists():
            raise FileNotFoundError(
                f"Classifier not found at {_CLASSIFIER_PATH}"
            )
        clf = joblib.load(_CLASSIFIER_PATH)
        logger.info(
            "Startup check: classifier loaded OK (%s).",
            type(clf).__name__,
        )
    except Exception as exc:
        logger.critical("FATAL: Exercise classifier failed to load: %s", exc)
        sys.exit(1)

    logger.info("Startup model validation complete.")
