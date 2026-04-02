import * as tf from '@tensorflow/tfjs';
import { Jimp } from 'jimp';
import fs from 'fs';
import path from 'path';

let customModel = null;
const IMG_SIZE = 32;

// Ensure tf backend is ready
await tf.ready();

const customLoadHandler = (dirPath) => {
    return {
        load: async () => {
            const modelJsonRaw = fs.readFileSync(path.join(dirPath, 'model.json'), 'utf8');
            const modelJson = JSON.parse(modelJsonRaw);
            const weightBuffer = fs.readFileSync(path.join(dirPath, 'weights.bin'));
            const weightData = new Uint8Array(weightBuffer).buffer;
            
            return {
                modelTopology: modelJson.modelTopology,
                weightSpecs: modelJson.weightsManifest[0].weights,
                weightData: weightData,
                format: modelJson.format,
                generatedBy: modelJson.generatedBy,
                convertedBy: modelJson.convertedBy
            };
        }
    };
};

export const loadModel = async () => {
    try {
        if (!customModel) {
            console.log("Loading carefully trained Custom CNN Model...");
            const modelDir = path.join(process.cwd(), "model");
            customModel = await tf.loadLayersModel(customLoadHandler(modelDir));
            console.log("Custom Model Loaded successfully!");
        }
    } catch (e) {
        console.error("Failed to load custom model:", e);
    }
};

const getImageTensor = async (imagePath) => {
    const image = await Jimp.read(imagePath);
    const { width, height, data } = image.bitmap;
    
    const numPixels = width * height;
    const values = new Int32Array(numPixels * 3);

    for (let i = 0; i < numPixels; i++) {
        values[i * 3 + 0] = data[i * 4 + 0]; // R
        values[i * 3 + 1] = data[i * 4 + 1]; // G
        values[i * 3 + 2] = data[i * 4 + 2]; // B
    }

    const tensor = tf.tensor3d(values, [height, width, 3], 'int32');
    const resizedImage = tf.image.resizeBilinear(tensor, [IMG_SIZE, IMG_SIZE]);
    const normalizedImage = resizedImage.div(255.0);
    
    // Dispose intermediate tensors to prevent memory leaks!
    tensor.dispose();
    resizedImage.dispose();
    
    return normalizedImage;
};

export const classifyImage = async (imagePath) => {
    if (!customModel) await loadModel();
    
    try {
        const tensor = await getImageTensor(imagePath);
        
        // Pass through model
        const batchedTensor = tensor.expandDims(0);
        const prediction = customModel.predict(batchedTensor);
        
        // Output format: [1, 2] probability array
        const results = await prediction.data();
        
        console.log(`Model Raw Predictions - Tops: ${(results[0]*100).toFixed(2)}%, Bottoms: ${(results[1]*100).toFixed(2)}%`);
        
        const categoryIndex = results[0] >= results[1] ? 0 : 1;
        const category = categoryIndex === 0 ? 'Tops' : 'Bottoms';
        
        // Properly dispose all remaining tensors!
        tf.dispose([tensor, batchedTensor, prediction]);
        
        return category;
    } catch (error) {
        console.error("Classification error:", error);
        return 'Tops'; // Safe fallback
    }
};
