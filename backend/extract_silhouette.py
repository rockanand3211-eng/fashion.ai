import sys
import os
import json

def print_output(success, body_type=None, error=None):
    out = {"success": success}
    if body_type is not None:
        out["body_type"] = body_type
    if error is not None:
        out["error"] = error
    sys.stdout.write(json.dumps(out))
    sys.stdout.flush()
    sys.exit(0)

try:
    if len(sys.argv) < 2:
        print_output(False, body_type="rectangle", error="No image file path provided")

    img_path = os.path.abspath(sys.argv[1])
    if not os.path.exists(img_path):
        print_output(False, error="File does not exist at path")

    # Import dependencies inside the try block to gracefully capture import errors
    import cv2
    import numpy as np
    import mediapipe as mp

    mp_selfie = mp.solutions.selfie_segmentation

    # Read the image
    image = cv2.imread(img_path)
    if image is None:
        print_output(False, error="OpenCV failed to read image format")

    h, w, _ = image.shape

    # Process selfie segmentation
    with mp_selfie.SelfieSegmentation(model_selection=1) as selfie_segmentation:
        # Convert BGR to RGB for MediaPipe processing
        rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        results = selfie_segmentation.process(rgb_image)
        
        # segmentation_mask contains values representing probability of foreground
        mask = results.segmentation_mask
        
        # Create binary mask (white silhouette on a black background)
        binary_mask = (mask > 0.5).astype(np.uint8) * 255
        
        # Output paths:
        # 1. Script-relative pointing to frontend public uploads (for local development assets)
        script_dir = os.path.dirname(os.path.abspath(__file__))
        script_output = os.path.join(os.path.dirname(script_dir), "frontend", "public", "uploads", "silhouette.png")
        
        # 2. Cwd relative (as fallback)
        cwd_output = os.path.join(os.getcwd(), "public", "uploads", "silhouette.png")
        
        # Write to both target paths to ensure static asset routing matches runtime folder
        for out_path in [script_output, cwd_output]:
            try:
                os.makedirs(os.path.dirname(out_path), exist_ok=True)
                cv2.imwrite(out_path, binary_mask)
            except Exception:
                pass
        
        # Find contours of the silhouette
        contours, _ = cv2.findContours(binary_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        if len(contours) > 0:
            # Find the largest contour (representing the person)
            largest_contour = max(contours, key=cv2.contourArea)
            x, y, bbox_w, bbox_h = cv2.boundingRect(largest_contour)
            
            # Calculate width relative to total image width
            relative_width = float(bbox_w) / w
            
            if relative_width > 0.38:
                body_type = "broad_shoulder"
            else:
                body_type = "lean"
        else:
            body_type = "rectangle"

        print_output(True, body_type=bodyType if 'bodyType' in locals() else body_type)

except Exception as e:
    print_output(False, body_type="rectangle", error=str(e))
