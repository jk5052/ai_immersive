// Unsplash API Configuration - Load from private config
let UNSPLASH_API_KEY = '';

// Load API key from private config
async function loadAPIKey() {
    try {
        const response = await fetch('./private/config.json');
        if (!response.ok) {
            throw new Error('Config file not found. Please create private/config.json');
        }
        const config = await response.json();
        UNSPLASH_API_KEY = config.UNSPLASH_API_KEY;
        console.log('✅ API Key loaded successfully');
    } catch (error) {
        console.error('❌ Failed to load API key:', error);
        statusText.textContent = 'API 키 로드 실패';
    }
}

// World themes for generation
const WORLD_THEMES = [
    'cyberpunk neon city at night with flying cars and holographic signs',
    'underwater ocean depths with bioluminescent creatures and coral',
    'space station orbiting a purple nebula with distant planets',
    'ancient mystical forest with glowing mushrooms and fairy lights',
    'post-apocalyptic desert with rusted machines and red dust storms',
    'floating sky islands connected by bridges in golden sunset',
    'steampunk industrial cityscape with brass gears and steam pipes',
    'virtual reality matrix world with green code and digital rain',
    'arctic ice palace with aurora borealis and crystal structures',
    'tokyo street at midnight with neon signs and rain reflections',
    'medieval castle courtyard during a thunderstorm',
    'alien planet with purple vegetation and three moons',
    'dream-like surreal landscape with melting clocks and floating objects',
    'bustling futuristic market with robots and holograms',
    'serene zen garden with cherry blossoms and koi pond at dawn'
];

// Gradient fallback colors for instant transitions
const GRADIENT_COLORS = [
    ['#667eea', '#764ba2'], // Purple
    ['#f093fb', '#f5576c'], // Pink
    ['#4facfe', '#00f2fe'], // Cyan
    ['#43e97b', '#38f9d7'], // Green
    ['#fa709a', '#fee140'], // Yellow
    ['#30cfd0', '#330867'], // Deep Blue
    ['#a8edea', '#fed6e3'], // Pastel
    ['#ff9a9e', '#fecfef'], // Rose
    ['#ffecd2', '#fcb69f'], // Peach
    ['#667eea', '#764ba2']  // Purple
];

// DOM Elements
const webcam = document.getElementById('webcam');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const statusText = document.getElementById('statusText');
const blinkCountEl = document.getElementById('blinkCount');
const bloodOverlay = document.getElementById('bloodOverlay');
const worldName = document.getElementById('worldName');
const container = document.getElementById('threejs-container');

// Three.js variables
let scene, camera, renderer;
let sphereBackground, webcamPlane;
let webcamTexture, backgroundTexture;
let currentGradientIndex = 0;
let currentThemeIndex = 0;

// State
let blinkCount = 0;
let isBlinking = false;
let isGenerating = false;

// Eye detection
const EAR_THRESHOLD = 0.25;
const CONSECUTIVE_FRAMES = 1;
let blinkFrameCounter = 0;

// MediaPipe Face Mesh
const faceMesh = new FaceMesh({
    locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
    }
});

faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
});

faceMesh.onResults(onResults);

// Initialize Three.js Scene
function initThreeJS() {
    // Scene
    scene = new THREE.Scene();
    
    // Camera - FIXED at center looking forward
    camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );
    camera.position.set(0, 0, 0); // Center of sphere
    camera.lookAt(0, 0, -1); // Look forward
    
    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);
    
    // Create Background Sphere (inverted - you're inside it)
    const sphereGeometry = new THREE.SphereGeometry(500, 60, 40);
    sphereGeometry.scale(-1, 1, 1); // Invert to see inside

    // Start with gradient material
    const gradientMaterial = createGradientMaterial(currentGradientIndex);
    sphereBackground = new THREE.Mesh(sphereGeometry, gradientMaterial);
    sphereBackground.position.set(0, 0, 0); // Ensure it's at center
    scene.add(sphereBackground);
    
    // Create Webcam Plane (circle in center)
    const circleGeometry = new THREE.CircleGeometry(2, 64);
    webcamTexture = new THREE.VideoTexture(webcam);
    webcamTexture.minFilter = THREE.LinearFilter;
    webcamTexture.magFilter = THREE.LinearFilter;
    
    const webcamMaterial = new THREE.MeshBasicMaterial({
        map: webcamTexture,
        side: THREE.DoubleSide
    });
    
    webcamPlane = new THREE.Mesh(circleGeometry, webcamMaterial);
    webcamPlane.position.set(0, 0, -5); // Directly in front of camera
    scene.add(webcamPlane);
    
    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
    scene.add(ambientLight);
    
    // Start animation loop
    animate();
    
    // Handle window resize
    window.addEventListener('resize', onWindowResize);
}

// Create gradient material for instant background
function createGradientMaterial(index) {
    const colors = GRADIENT_COLORS[index % GRADIENT_COLORS.length];

    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 2048;
    const ctx = canvas.getContext('2d');

    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, colors[0]);
    gradient.addColorStop(1, colors[1]);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const texture = new THREE.CanvasTexture(canvas);
    return new THREE.MeshBasicMaterial({ map: texture, side: THREE.FrontSide });
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    
    // Subtle background rotation only (not camera!)
    if (sphereBackground) {
        sphereBackground.rotation.y += 0.0003;
    }
    
    // Update webcam texture
    if (webcamTexture) {
        webcamTexture.needsUpdate = true;
    }
    
    renderer.render(scene, camera);
}

// Window resize handler
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// Initialize webcam
async function initWebcam() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480 }
        });
        webcam.srcObject = stream;
        
        webcam.onloadedmetadata = () => {
            canvas.width = webcam.videoWidth;
            canvas.height = webcam.videoHeight;
            statusText.textContent = '눈 깜박임 감지 중...';
            
            // Start detection loop
            detectBlinks();
            
            // Start API generation in background
            generateNewWorld();
        };
    } catch (err) {
        console.error('웹캠 접근 에러:', err);
        statusText.textContent = '웹캠 접근 실패';
    }
}

// Calculate Eye Aspect Ratio
function calculateEAR(eye) {
    const v1 = Math.hypot(eye[1].x - eye[5].x, eye[1].y - eye[5].y);
    const v2 = Math.hypot(eye[2].x - eye[4].x, eye[2].y - eye[4].y);
    const h = Math.hypot(eye[0].x - eye[3].x, eye[0].y - eye[3].y);
    return (v1 + v2) / (2.0 * h);
}

// Process face mesh results
function onResults(results) {
    if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
        statusText.textContent = '얼굴을 찾는 중...';
        return;
    }

    const landmarks = results.multiFaceLandmarks[0];
    
    const leftEye = [
        landmarks[33], landmarks[160], landmarks[158],
        landmarks[133], landmarks[153], landmarks[144]
    ];
    
    const rightEye = [
        landmarks[362], landmarks[385], landmarks[387],
        landmarks[263], landmarks[373], landmarks[380]
    ];
    
    const leftEAR = calculateEAR(leftEye);
    const rightEAR = calculateEAR(rightEye);
    const avgEAR = (leftEAR + rightEAR) / 2.0;
    
    statusText.textContent = `EAR: ${avgEAR.toFixed(3)} ${avgEAR < EAR_THRESHOLD ? '👁️' : '👀'}`;
    
    if (avgEAR < EAR_THRESHOLD) {
        blinkFrameCounter++;
        if (blinkFrameCounter >= CONSECUTIVE_FRAMES && !isBlinking) {
            isBlinking = true;
            onBlinkDetected();
        }
    } else {
        if (blinkFrameCounter >= CONSECUTIVE_FRAMES) {
            isBlinking = false;
        }
        blinkFrameCounter = 0;
    }
}

// Blink detection loop
async function detectBlinks() {
    if (webcam.readyState === 4) {
        await faceMesh.send({ image: webcam });
    }
    requestAnimationFrame(detectBlinks);
}

// Handle blink detection
function onBlinkDetected() {
    console.log('👁️ 눈 깜박임 감지!');
    blinkCount++;
    blinkCountEl.textContent = blinkCount;
    
    // Trigger blood effect
    triggerBloodEffect();
    
    // INSTANT transition to gradient (no waiting!)
    setTimeout(() => {
        switchToGradientWorld();
        // Start generating new world in background
        generateNewWorld();
    }, 200);
}

// Trigger blood splatter effect
function triggerBloodEffect() {
    bloodOverlay.classList.add('active');
    setTimeout(() => {
        bloodOverlay.classList.remove('active');
    }, 400);
}

// INSTANT transition to gradient world (no loading!)
function switchToGradientWorld() {
    currentGradientIndex++;
    const newMaterial = createGradientMaterial(currentGradientIndex);
    sphereBackground.material.dispose();
    sphereBackground.material = newMaterial;
    
    const theme = WORLD_THEMES[currentThemeIndex % WORLD_THEMES.length];
    worldName.textContent = extractThemeName(theme);
    worldName.classList.add('show');
    
    setTimeout(() => {
        worldName.classList.remove('show');
    }, 3000);
}

// Generate new AI world (background - no blocking!)
async function generateNewWorld() {
    const theme = WORLD_THEMES[currentThemeIndex % WORLD_THEMES.length];
    currentThemeIndex++;

    const prompt = `A cinematic 360-degree panoramic view of ${theme}. Equirectangular projection, immersive, ultra-realistic, moody lighting, dramatic composition, 8k resolution.`;

    console.log('🌍 백그라운드에서 AI 세계 생성 시작...');
    console.log('📝 Theme:', theme);

    try {
        console.log('📡 로컬 서버로 API 호출 중...');
        const response = await fetch('http://localhost:3000/api/generate-image', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ prompt: prompt })
        });

        console.log('📬 Response status:', response.status);

        if (!response.ok) {
            const errorData = await response.json();
            console.error('❌ API 에러 상세:', errorData);
            console.warn('⚠️ API 호출 실패 - 그래디언트로 폴백합니다');
            return; // 그래디언트만 사용하고 반환
        }

        const data = await response.json();
        console.log('✅ API 응답 받음:', data);
        const imageUrl = data.data[0].url;

        // Use proxy to avoid CORS issues
        const proxyUrl = `http://localhost:3000/api/proxy-image?url=${encodeURIComponent(imageUrl)}`;

        console.log('🖼️ 이미지 로딩 중...', proxyUrl);

        // Load texture
        const textureLoader = new THREE.TextureLoader();
        textureLoader.load(
            proxyUrl,
            (texture) => {
                console.log('✅ AI 배경 로드 완료!');

                // Flip texture to match inverted sphere geometry
                texture.flipY = false;
                texture.needsUpdate = true;

                // Replace gradient with AI image
                const newMaterial = new THREE.MeshBasicMaterial({
                    map: texture,
                    side: THREE.FrontSide  // Changed from BackSide
                });

                sphereBackground.material.dispose();
                sphereBackground.material = newMaterial;
            },
            (progress) => {
                console.log('⏳ 로딩 진행:', (progress.loaded / progress.total * 100).toFixed(1) + '%');
            },
            (error) => {
                console.error('❌ 텍스처 로딩 실패:', error);
            }
        );
        
    } catch (error) {
        console.error('❌ 전체 에러:', error);
        console.error('❌ Error message:', error.message);
        console.error('❌ Error stack:', error.stack);
        // Keep gradient if API fails
    }
}

// Extract theme name
function extractThemeName(theme) {
    const keywords = theme.split(' ').slice(0, 3).join(' ');
    return keywords.toUpperCase();
}

// Initialize everything
window.addEventListener('load', async () => {
    await loadAPIKey();
    initThreeJS();
    initWebcam();
});

// Keyboard shortcut for testing
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        onBlinkDetected();
    }
});