import * as tf from "@tensorflow/tfjs";
import fs from "fs";
import path from "path";
import jpeg from "jpeg-js";

const TRAIN_DIR = path.join(process.cwd(), "dataset", "train");
const Categories = ["top", "bottom"];
const IMG_SIZE = 32;

const loadImagesFromDirectory = (dir, label) => {
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.jpg') || f.endsWith('.jpeg'));
    const images = [];
    const labels = [];
    
    for (const file of files) {
        const filePath = path.join(dir, file);
        const buffer = fs.readFileSync(filePath);
        
        // Decode image using jpeg-js
        const rawImageData = jpeg.decode(buffer, { useTArray: true });
        
        // Convert to tensor [height, width, 4] -> keep first 3 channels
        const numChannels = 3;
        const numPixels = rawImageData.width * rawImageData.height;
        const values = new Int32Array(numPixels * numChannels);
        
        for (let i = 0; i < numPixels; i++) {
            for (let channel = 0; channel < numChannels; ++channel) {
                values[i * numChannels + channel] = rawImageData.data[i * 4 + channel];
            }
        }
        
        const decodedImage = tf.tensor3d(values, [rawImageData.height, rawImageData.width, numChannels], 'int32');
        
        // Resize and normalize
        const resizedImage = tf.image.resizeBilinear(decodedImage, [IMG_SIZE, IMG_SIZE]);
        const normalizedImage = resizedImage.div(255.0);
        
        images.push(normalizedImage);
        labels.push(label);
        
        // Memory management
        decodedImage.dispose();
    }
    
    return { images, labels };
};

const prepareData = () => {
    let allImages = [];
    let allLabels = [];
    
    console.log("Loading training data...");
    for (let i = 0; i < Categories.length; i++) {
        const categoryDir = path.join(TRAIN_DIR, Categories[i]);
        if (fs.existsSync(categoryDir)) {
            console.log(`Loading category: ${Categories[i]} (Label: ${i})`);
            const { images, labels } = loadImagesFromDirectory(categoryDir, i);
            allImages = allImages.concat(images);
            allLabels = allLabels.concat(labels);
        } else {
            console.log(`Warning: Directory not found - ${categoryDir}`);
        }
    }
    
    const xs = tf.stack(allImages);
    const ys1d = tf.tensor1d(allLabels, 'int32');
    const ys = tf.oneHot(ys1d, 2);
    
    // Cleanup individual tensors
    allImages.forEach(img => img.dispose());
    ys1d.dispose();
    
    return { xs, ys };
};

const buildModel = () => {
    const model = tf.sequential();
    
    model.add(tf.layers.flatten({ inputShape: [IMG_SIZE, IMG_SIZE, 3] }));
    model.add(tf.layers.dense({ units: 64, activation: 'relu' }));
    model.add(tf.layers.dense({ units: 2, activation: 'softmax' }));
    
    model.compile({
        optimizer: 'adam',
        loss: 'categoricalCrossentropy',
        metrics: ['accuracy']
    });
    
    return model;
};

const trainModel = async () => {
    console.log("Initializing model using pure fast MLP...");
    tf.env().set('PROD', true); // Suppress warnings
    
    const { xs, ys } = prepareData();
    console.log(`Loaded ${xs.shape[0]} images correctly.`);
    
    const model = buildModel();
    model.summary();
    
    console.log("Starting training...");
    await model.fit(xs, ys, {
        epochs: 5,
        batchSize: 32,
        shuffle: true,
        callbacks: {
            onEpochEnd: (epoch, logs) => {
                console.log(`Epoch ${epoch + 1}: loss = ${logs.loss.toFixed(4)}, accuracy = ${logs.acc.toFixed(4)}`);
            }
        }
    });
    
    console.log("Saving model using pure JS IO Handler...");
    const modelSaveDir = path.join(process.cwd(), "model");
    
    const customFileHandler = (dirPath) => {
        return {
            save: async (modelArtifacts) => {
                if (!fs.existsSync(dirPath)) {
                    fs.mkdirSync(dirPath, { recursive: true });
                }
                const modelJson = {
                    format: modelArtifacts.format,
                    generatedBy: modelArtifacts.generatedBy,
                    convertedBy: modelArtifacts.convertedBy,
                    modelTopology: modelArtifacts.modelTopology,
                    weightsManifest: [{
                        paths: ['weights.bin'],
                        weights: modelArtifacts.weightSpecs
                    }]
                };
                fs.writeFileSync(path.join(dirPath, 'model.json'), JSON.stringify(modelJson));
                if (modelArtifacts.weightData) {
                    fs.writeFileSync(path.join(dirPath, 'weights.bin'), new Uint8Array(modelArtifacts.weightData));
                }
                return {
                    modelArtifactsInfo: {
                        dateSaved: new Date(),
                        modelTopologyType: 'JSON',
                        modelTopologyBytes: JSON.stringify(modelArtifacts.modelTopology).length,
                        weightDataBytes: modelArtifacts.weightData ? modelArtifacts.weightData.byteLength : 0,
                    }
                };
            }
        };
    };

    await model.save(customFileHandler(modelSaveDir));
    console.log("Model successfully saved to:", modelSaveDir);
};

trainModel().catch(console.error);
