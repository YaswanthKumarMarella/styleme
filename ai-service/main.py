import io
import cv2
import math
import numpy as np
from PIL import Image
from fastapi import FastAPI, File, UploadFile
from fastapi.responses import JSONResponse, Response
import rembg
import torch
import torchvision.models as models
import torchvision.transforms as transforms
import mediapipe as mp
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- Neural Compatibility Engine (MobileNetV2 based) ----
print("Loading feature extraction model...")
model = models.mobilenet_v2(weights=models.MobileNet_V2_Weights.IMAGENET1K_V1)
model.eval()
feature_extractor = torch.nn.Sequential(*list(model.children())[:-1])
transform_image = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

def get_embedding(img: Image.Image):
    img = img.convert("RGB")
    tensor = transform_image(img).unsqueeze(0)
    with torch.no_grad():
        features = feature_extractor(tensor)
    return features.flatten().numpy()

def cosine_similarity(v1, v2):
    return np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2))

@app.post("/compatibility")
async def compatibility_score(top: UploadFile = File(...), bottom: UploadFile = File(...)):
    top_img = Image.open(io.BytesIO(await top.read()))
    bottom_img = Image.open(io.BytesIO(await bottom.read()))
    
    emb_top = get_embedding(top_img)
    emb_bot = get_embedding(bottom_img)
    
    score = float(cosine_similarity(emb_top, emb_bot))
    normalized_score = max(0.0, min(100.0, ((score + 1.0) / 2.0) * 100.0))
    return JSONResponse(content={"score": normalized_score})

# ---- Background Removal ----
@app.post("/remove-bg")
async def remove_background(file: UploadFile = File(...)):
    contents = await file.read()
    input_image = Image.open(io.BytesIO(contents)).convert("RGBA")
    output_image = rembg.remove(input_image)
    
    img_byte_arr = io.BytesIO()
    output_image.save(img_byte_arr, format='PNG')
    return Response(content=img_byte_arr.getvalue(), media_type="image/png")

# ---- Offline Virtual Try-On (MediaPipe + OpenCV) ----
try:
    import mediapipe as mp
    mp_pose = mp.solutions.pose
    pose = mp_pose.Pose(static_image_mode=True, min_detection_confidence=0.5)
    USE_MEDIAPIPE = True
except Exception as e:
    print(f"MediaPipe failed to load (common on Py3.12), falling back to basic overlay. Error: {e}")
    USE_MEDIAPIPE = False

def overlay_transparent(background_img, img_to_overlay_t, x, y, overlay_size=None):
    try:
        bg_h, bg_w, _ = background_img.shape
        if overlay_size is not None:
            img_to_overlay_t = cv2.resize(img_to_overlay_t, overlay_size)
    
        h, w, _ = img_to_overlay_t.shape
        
        if img_to_overlay_t.shape[2] == 3:
            img_to_overlay_t = cv2.cvtColor(img_to_overlay_t, cv2.COLOR_BGR2BGRA)
            
        y1, y2 = max(0, y), min(bg_h, y + h)
        x1, x2 = max(0, x), min(bg_w, x + w)
        
        y1o, y2o = max(0, -y), h - max(0, (y + h) - bg_h)
        x1o, x2o = max(0, -x), w - max(0, (x + w) - bg_w)
        
        if y1 >= y2 or x1 >= x2 or y1o >= y2o or x1o >= x2o:
            return background_img
            
        alpha_s = img_to_overlay_t[y1o:y2o, x1o:x2o, 3] / 255.0
        alpha_l = 1.0 - alpha_s
        
        for c in range(0, 3):
            background_img[y1:y2, x1:x2, c] = (alpha_s * img_to_overlay_t[y1o:y2o, x1o:x2o, c] +
                                              alpha_l * background_img[y1:y2, x1:x2, c])
        return background_img
    except Exception as e:
        print("Overlay error:", e)
        return background_img

@app.post("/try-on")
async def virtual_try_on(person: UploadFile = File(...), top: UploadFile = File(None), bottom: UploadFile = File(None)):
    person_img_bytes = await person.read()
    person_np = np.frombuffer(person_img_bytes, np.uint8)
    person_cv2 = cv2.imdecode(person_np, cv2.IMREAD_UNCHANGED)
    
    if person_cv2 is None:
        return JSONResponse(status_code=400, content={"error": "Invalid person image"})
        
    output_img = person_cv2.copy()
    if output_img.shape[2] == 3:
        output_img = cv2.cvtColor(output_img, cv2.COLOR_BGR2BGRA)
    h, w, _ = output_img.shape

    if not USE_MEDIAPIPE:
        print("Using basic geometric overlay because MediaPipe is unavailable.")
        if bottom:
            bot_cv2 = cv2.imdecode(np.frombuffer(await bottom.read(), np.uint8), cv2.IMREAD_UNCHANGED)
            bot_ready = cv2.cvtColor(np.array(rembg.remove(Image.fromarray(cv2.cvtColor(bot_cv2, cv2.COLOR_BGRA2RGBA)))), cv2.COLOR_RGBA2BGRA)
            output_img = overlay_transparent(output_img, bot_ready, int(w*0.25), int(h*0.5), (int(w*0.5), int(h*0.4)))
        if top:
            top_cv2 = cv2.imdecode(np.frombuffer(await top.read(), np.uint8), cv2.IMREAD_UNCHANGED)
            top_ready = cv2.cvtColor(np.array(rembg.remove(Image.fromarray(cv2.cvtColor(top_cv2, cv2.COLOR_BGRA2RGBA)))), cv2.COLOR_RGBA2BGRA)
            output_img = overlay_transparent(output_img, top_ready, int(w*0.2), int(h*0.15), (int(w*0.6), int(h*0.4)))
            
        _, buffer = cv2.imencode('.png', output_img)
        return Response(content=buffer.tobytes(), media_type="image/png")
        
    rgb_img = cv2.cvtColor(person_cv2, cv2.COLOR_BGR2RGB)
    results = pose.process(rgb_img)
    
    if not results.pose_landmarks:
        _, buffer = cv2.imencode('.png', person_cv2)
        return Response(content=buffer.tobytes(), media_type="image/png")
        
    landmarks = results.pose_landmarks.landmark
    output_img = person_cv2.copy()
    if output_img.shape[2] == 3:
        output_img = cv2.cvtColor(output_img, cv2.COLOR_BGR2BGRA)
    h, w, _ = output_img.shape
        
    left_shoulder = landmarks[mp_pose.PoseLandmark.LEFT_SHOULDER.value]
    right_shoulder = landmarks[mp_pose.PoseLandmark.RIGHT_SHOULDER.value]
    left_hip = landmarks[mp_pose.PoseLandmark.LEFT_HIP.value]
    right_hip = landmarks[mp_pose.PoseLandmark.RIGHT_HIP.value]
    
    # Process Bottoms
    if bottom:
        bottom_bytes = await bottom.read()
        if len(bottom_bytes) > 0:
            bottom_np = np.frombuffer(bottom_bytes, np.uint8)
            bottom_cv2 = cv2.imdecode(bottom_np, cv2.IMREAD_UNCHANGED)
            if bottom_cv2 is not None:
                # Remove BG from bottom clothing
                bot_pil = Image.fromarray(cv2.cvtColor(bottom_cv2, cv2.COLOR_BGRA2RGBA))
                bot_no_bg = rembg.remove(bot_pil)
                bot_ready = cv2.cvtColor(np.array(bot_no_bg), cv2.COLOR_RGBA2BGRA)
                
                hip_w = int(abs(right_hip.x - left_hip.x) * w * 2.5)
                hip_h = int(h * (landmarks[mp_pose.PoseLandmark.LEFT_ANKLE.value].y - left_hip.y) * 1.0)
                
                bot_y = int(min(left_hip.y, right_hip.y) * h - (hip_h * 0.05))
                bot_x = int(right_hip.x * w - (hip_w * 0.4))
                
                output_img = overlay_transparent(output_img, bot_ready, bot_x, bot_y, (hip_w, hip_h))

    # Process Tops
    if top:
        top_bytes = await top.read()
        if len(top_bytes) > 0:
            top_np = np.frombuffer(top_bytes, np.uint8)
            top_cv2 = cv2.imdecode(top_np, cv2.IMREAD_UNCHANGED)
            if top_cv2 is not None:
                # Remove BG
                top_pil = Image.fromarray(cv2.cvtColor(top_cv2, cv2.COLOR_BGRA2RGBA))
                top_no_bg = rembg.remove(top_pil)
                top_ready = cv2.cvtColor(np.array(top_no_bg), cv2.COLOR_RGBA2BGRA)
                
                shoulder_w = int(abs(right_shoulder.x - left_shoulder.x) * w * 2.5) 
                torso_h = int(abs(left_hip.y - left_shoulder.y) * h * 1.5)
                
                top_y = int(min(left_shoulder.y, right_shoulder.y) * h - (torso_h * 0.15))
                top_x = int(right_shoulder.x * w - (shoulder_w * 0.4))
                
                output_img = overlay_transparent(output_img, top_ready, top_x, top_y, (shoulder_w, torso_h))
                
    _, buffer = cv2.imencode('.png', output_img)
    return Response(content=buffer.tobytes(), media_type="image/png")
