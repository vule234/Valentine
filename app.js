import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// =============================================================================
// 🎵 GLOBAL STATE & UI LOGIC (Keypad/Album)
// =============================================================================
const state = {
    password: '',
    correctPassword: '2009',
    musicPlaying: false,
    userInteracted: false,
    scratchPercentage: 0
};

// DOM Elements
const getElements = () => {
    console.log('Getting DOM elements...');
    const elements = {
        keypadScreen: document.getElementById('keypadScreen'),
        albumScreen: document.getElementById('albumScreen'),
        giftScreen: document.getElementById('giftScreen'),
        dots: document.querySelectorAll('.dot'),
        keyButtons: document.querySelectorAll('.key-btn'),
        keypadCard: document.querySelector('.keypad-card'),
        scratchCanvas: document.getElementById('scratchCanvas'),
        openGiftBtn: document.getElementById('openGiftBtn'),
        bgMusic: document.getElementById('bgMusic'),
        soundToggle: document.getElementById('soundToggle'),
        soundOn: document.getElementById('soundOn'),
        soundOff: document.getElementById('soundOff'),
    };

    // Debug logging
    console.log('Found keypad buttons:', elements.keyButtons.length);
    console.log('Keypad buttons:', Array.from(elements.keyButtons).map(btn => btn.dataset.key));

    return elements;
};

// UI Transitions
function switchScreen(fromScreen, toScreen) {
    fromScreen.classList.remove('active');
    if (toScreen.id === 'giftScreen') {
        document.body.style.transition = 'background-color 1.5s ease';
        document.body.style.backgroundColor = 'transparent'; // Transparent background

        // Store camera position for later use in init3DExperience
        window.giftScreenCameraSettings = {
            position: { x: 0, y: 0, z: 90 }, // Closer distance for smaller heart
            lookAt: { x: 0, y: 25, z: 0 },
            fov: 60
        };
    }
    setTimeout(() => toScreen.classList.add('active'), 500);
}

// Audio Handling
function playMusic() {
    const els = getElements();
    if (els.bgMusic && state.userInteracted && !state.musicPlaying) {
        els.bgMusic.play().then(() => {
            state.musicPlaying = true;
            updateSoundIcon(true);
        }).catch(error => {
            console.warn('Audio playback failed:', error);
        });
    }
}
function toggleMusic() {
    const els = getElements();
    if (state.musicPlaying) {
        els.bgMusic.pause();
        state.musicPlaying = false;
        updateSoundIcon(false);
    }
    else {
        els.bgMusic.play().then(() => {
            state.musicPlaying = true;
            updateSoundIcon(true);
        }).catch(error => {
            console.warn('Audio playback failed:', error);
        });
    }
}
function updateSoundIcon(isPlaying) {
    const els = getElements();
    if (isPlaying) {
        els.soundOn.style.display = 'block'; els.soundOff.style.display = 'none';
        if (els.giftScreen.classList.contains('active')) els.soundToggle.style.color = '#ff4d6d';
    } else {
        els.soundOn.style.display = 'none'; els.soundOff.style.display = 'block';
    }
}


// Keypad Init
function initKeypad() {
    console.log('Initializing keypad...');
    const els = getElements();

    // Remove gradient particles background
    const bg = document.querySelector('.floating-hearts-bg');
    if (bg) {
        bg.innerHTML = '';
    }

    // Add event listeners to keypad buttons
    if (els.keyButtons && els.keyButtons.length > 0) {
        console.log('Adding event listeners to', els.keyButtons.length, 'keypad buttons');
        els.keyButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                console.log('Keypad button clicked:', btn.dataset.key);
                e.preventDefault();

                if (!state.userInteracted) {
                    state.userInteracted = true;
                }

                const k = btn.dataset.key;
                console.log('Processing key:', k);

                if (k === 'clear') {
                    console.log('Clearing password');
                    state.password = '';
                    updateDisplay();
                }
                else if (k === 'enter') {
                    console.log('Checking password');
                    checkPass();
                }
                else if (state.password.length < 4) {
                    console.log('Adding digit to password:', k);
                    state.password += k;
                    updateDisplay();
                    console.log('Current password:', state.password);

                    if (state.password.length === 4) {
                        console.log('Password complete, checking in 300ms');
                        setTimeout(checkPass, 300);
                    }
                } else {
                    console.log('Password already at max length');
                }
            });

            // Also add touch events for mobile
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                console.log('Touch event on button:', btn.dataset.key);
                btn.click();
            });
        });
    } else {
        console.error('No keypad buttons found!');
    }
}
function updateDisplay() {
    console.log('Updating display with password length:', state.password.length);
    const els = getElements();
    els.dots.forEach((d, i) => {
        const shouldFill = i < state.password.length;
        d.classList.toggle('filled', shouldFill);
        console.log(`Dot ${i}: ${shouldFill ? 'filled' : 'empty'}`);
    });
}

function checkPass() {
    console.log('Checking password:', state.password, 'against:', state.correctPassword);
    const els = getElements();

    if (state.password === state.correctPassword) {
        console.log('Password correct! Unlocking...');
        els.keypadCard.style.animation = 'fadeInScale 0.5s reverse';
        setTimeout(() => {
            switchScreen(els.keypadScreen, els.albumScreen);
            initAlbum();
        }, 500);
    } else {
        console.log('Password incorrect! Shaking...');
        els.keypadCard.classList.add('shake');
        state.password = '';
        updateDisplay();
        setTimeout(() => els.keypadCard.classList.remove('shake'), 500);
    }
}

// Album Init
function initAlbum() {
    const els = getElements();
    const cvs = els.scratchCanvas;
    const ctx = cvs.getContext('2d');
    const w = cvs.parentElement.offsetWidth; const h = cvs.parentElement.offsetHeight;
    cvs.width = w; cvs.height = h;

    ctx.fillStyle = '#ffb8c0'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ff9a9e'; for (let i = 0; i < 50; i++) ctx.fillText('❤️', Math.random() * w, Math.random() * h);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px Quicksand'; ctx.textAlign = 'center';
    ctx.fillText('✨ Cào để xem bất ngờ ✨', w / 2, h / 2);

    let isScratching = false;
    const scratch = (e) => {
        if (!isScratching) return;
        const r = cvs.getBoundingClientRect();
        const x = (e.clientX || e.touches[0].clientX) - r.left, y = (e.clientY || e.touches[0].clientY) - r.top;
        ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(x, y, 25, 0, Math.PI * 2); ctx.fill();
        if (state.scratchPercentage <= 50) {
            state.scratchPercentage += 0.5;
            if (state.scratchPercentage > 40) { // Unlocks easily
                cvs.style.transition = 'opacity 0.5s'; cvs.style.opacity = '0';
                setTimeout(() => cvs.style.display = 'none', 500); els.openGiftBtn.classList.remove('hidden');
            }
        }
    }
    cvs.addEventListener('mousedown', () => isScratching = true); cvs.addEventListener('mouseup', () => isScratching = false);
    cvs.addEventListener('mousemove', scratch); cvs.addEventListener('touchstart', () => isScratching = true);
    cvs.addEventListener('touchend', () => isScratching = false); cvs.addEventListener('touchmove', scratch);

    els.openGiftBtn.addEventListener('click', () => {
        // Start playing music when gift button is clicked
        state.userInteracted = true;
        playMusic();
        
        // Switch to gift screen and init 3D experience
        switchScreen(els.albumScreen, els.giftScreen);
        setTimeout(init3DExperience, 100);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM Content Loaded - Initializing application...');
    initKeypad();
    const t = document.getElementById('soundToggle');
    if (t) t.addEventListener('click', toggleMusic);
});


// =============================================================================
// ❤️ 3D GALAXY HEART EXPERIENCE
// =============================================================================
function init3DExperience() {
    const overlay = document.querySelector('.ui-overlay');
    if (overlay) overlay.classList.add('visible');

    const container = document.getElementById('canvas-container');
    container.innerHTML = '';

    // 1. SCENE & CAMERA
    const scene = new THREE.Scene();
    scene.background = null; // Transparent background
    scene.fog = null; // Remove fog for transparent background

    // Optimize camera for mobile devices
    const isMobile = window.innerWidth <= 768;
    const isIPhoneX = window.innerWidth === 375 && window.innerHeight === 812;
    const fov = isMobile ? 70 : 60; // Adjusted FOV for better heart sizing
    const camera = new THREE.PerspectiveCamera(fov, window.innerWidth / window.innerHeight, 0.1, 1000);

    // Use saved camera settings if available, otherwise use defaults
    if (window.giftScreenCameraSettings) {
        const settings = window.giftScreenCameraSettings;
        // Adjust camera distance for better heart sizing
        const mobileDistance = isMobile ? 100 : settings.position.z;
        const desktopDistance = isMobile ? 100 : 80; // Closer for desktop too
        camera.position.set(settings.position.x, settings.position.y, isMobile ? mobileDistance : desktopDistance);
        camera.fov = settings.fov;
        camera.updateProjectionMatrix();
        camera.lookAt(settings.lookAt.x, settings.lookAt.y, settings.lookAt.z);
    } else {
        // Default position adjusted for better heart sizing
        const defaultZ = isMobile ? 100 : 80; // Closer distance for smaller heart
        camera.position.set(0, 25, defaultZ);
    }

    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: true // Enable transparency
    });
    renderer.setSize(window.innerWidth, window.innerHeight);

    // Optimize pixel ratio for mobile
    const pixelRatio = isMobile ? 2 : Math.min(window.devicePixelRatio, 4);
    renderer.setPixelRatio(pixelRatio);

    renderer.setClearColor(0x000000, 0); // Transparent background (alpha = 0)
    renderer.toneMapping = THREE.ACESFilmicToneMapping; // Better for cinematic look
    renderer.toneMappingExposure = 1.2; // Slightly increased exposure
    renderer.outputColorSpace = THREE.SRGBColorSpace; // Better color reproduction

    // Performance optimizations for mobile
    if (isMobile) {
        renderer.powerPreference = 'high-performance';
        renderer.antialias = true;
    }
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.enableZoom = false; // Disable zoom completely
    controls.minDistance = 120; // Set minimum distance to match our camera position
    controls.maxDistance = 120; // Set maximum distance to match our camera position
    controls.autoRotate = false; // Disable auto-rotation
    controls.maxPolarAngle = Math.PI / 1.5; // Prevent going too low under the floor
    controls.minAzimuthAngle = 0; // Limit horizontal rotation
    controls.maxAzimuthAngle = 0; // Lock horizontal rotation completely

    // 2. POST PROCESSING (REDUCED BLOOM FOR LESS BRIGHTNESS)
    const renderScene = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.2, 0.6, 0.75);
    bloomPass.threshold = 0.7; // Very high threshold to minimize bloom
    bloomPass.strength = 0.2; // Minimal strength
    bloomPass.radius = 0.1; // Very small radius

    const composer = new EffectComposer(renderer);
    composer.addPass(renderScene);
    composer.addPass(bloomPass);

    // 3. GLOWING 3D PINK PARTICLE HEART (REDUCED BRIGHTNESS)
    function createHeart() {
        const geometry = new THREE.BufferGeometry();
        // Optimize particle count and scale for mobile
        const isMobile = window.innerWidth <= 768;
        const count = isMobile ? 20000 : 50000; // Further reduced particles for smaller heart
        const positions = [];
        const colors = [];
        const sizes = [];
        const randomness = [];
        const edgeFactors = []; // New attribute for edge density control

        // Softer pink color throughout
        const colorCore = new THREE.Color('#ff6699'); // Softer pink
        const colorInner = new THREE.Color('#ff6699'); // Softer pink
        const colorMid = new THREE.Color('#ff6699'); // Softer pink
        const colorOuter = new THREE.Color('#ff6699'); // Softer pink
        const colorEdge = new THREE.Color('#ff6699'); // Same softer pink

        for (let i = 0; i < count; i++) {
            const t = Math.random() * Math.PI * 2;
            // Heart shape formula
            let x = 16 * Math.pow(Math.sin(t), 3);
            let y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);

            // Enhanced 3D thickness with more depth
            let z = (Math.random() - 0.5) * 40; // Increased Z depth for more 3D effect

            // Uniform distribution without edge bias
            const r = Math.random();
            const globalScale = isMobile ? 1.5 : 2.0; // Even smaller scale for better fit

            x *= r * globalScale;
            y *= r * globalScale;
            z *= r * globalScale;

            // Enhanced scattering for volumetric effect
            x += (Math.random() - 0.5) * 1.5;
            y += (Math.random() - 0.5) * 1.5;
            z += (Math.random() - 0.5) * 1.5;

            positions.push(x, y, z);
            edgeFactors.push(r);

            // Enhanced gradient with smoother transitions for better 3D effect
            const dist = Math.sqrt(x * x + y * y + z * z);
            const normalizedDist = dist / (35 * globalScale);
            const color = new THREE.Color();

            // Create completely uniform bright pink color
            color.copy(colorCore);

            colors.push(color.r, color.g, color.b);

            // Variable sizes with gradient effect (smaller particles at edges, larger at core)
            let sizeMultiplier;
            if (normalizedDist < 0.2) {
                // Core particles - larger
                sizeMultiplier = 1.5 + (1.0 - normalizedDist * 5) * 0.5;
            } else if (normalizedDist < 0.6) {
                // Mid particles - medium
                sizeMultiplier = 1.2 + (0.6 - normalizedDist) * 0.5;
            } else {
                // Edge particles - smaller
                sizeMultiplier = 0.8 + (1.0 - normalizedDist) * 0.4;
            }
            sizes.push((Math.random() * 0.8 + 0.4) * sizeMultiplier); // Better size distribution
            randomness.push(Math.random());
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('vColor', new THREE.Float32BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
        geometry.setAttribute('aRandom', new THREE.Float32BufferAttribute(randomness, 1));
        geometry.setAttribute('edgeFactor', new THREE.Float32BufferAttribute(edgeFactors, 1));

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uPixelRatio: { value: renderer.getPixelRatio() },
                uGlowIntensity: { value: 0.6 }, // Increased for uniform glow
                uCoreIntensity: { value: 0.6 }  // Made equal to glow for uniformity
            },
            vertexShader: `
                uniform float uTime;
                uniform float uPixelRatio;
                uniform float uGlowIntensity;
                uniform float uCoreIntensity;
                attribute float size;
                attribute vec3 vColor;
                attribute float aRandom;
                attribute float edgeFactor;
                varying vec3 vColorOut;
                varying float vAlpha;
                varying float vGlow;
                void main() {
                    vColorOut = vColor;
                    vec3 pos = position;
                    
                    // Softer heartbeat with reduced pulsing
                    float beat = 1.0 + 0.04 * sin(uTime * 3.0 + aRandom * 2.0);
                    pos *= beat;
                    
                    // Reduced volumetric movement
                    float jitterX = sin(uTime * 4.0 + aRandom * 6.0) * 0.02;
                    float jitterY = cos(uTime * 3.0 + aRandom * 4.0) * 0.02;
                    float jitterZ = sin(uTime * 5.0 + aRandom * 8.0) * 0.02;
                    vec3 animatedPos = pos + vec3(jitterX, jitterY, jitterZ);
                    
                    // Softer floating motion
                    animatedPos.y += sin(uTime * 1.5 + aRandom * 3.0) * 0.4;
                    animatedPos.x += cos(uTime * 1.2 + aRandom * 2.0) * 0.3;
                    animatedPos.z += sin(uTime * 1.0 + aRandom * 2.5) * 0.2;
                    
                    vec4 mvPosition = modelViewMatrix * vec4(animatedPos, 1.0);
                    gl_Position = projectionMatrix * mvPosition;
                    gl_PointSize = size * uPixelRatio * (400.0 / -mvPosition.z);
                    
                    // Minimal brightness variation
                    float corePulse = sin(uTime * 2.0 + aRandom * 2.0) * 0.05 + 0.95;
                    float edgePulse = sin(uTime * 3.0 + aRandom * 5.0) * 0.2 + 0.7;
                    float nebulaPulse = sin(uTime * 1.5 + aRandom * 1.5) * 0.1 + 0.85;
                    
                    // Reduced alpha with edge density and core intensity
                    vAlpha = (0.5 + 0.3 * sin(uTime * 2.5 + aRandom * 8.0)) * nebulaPulse;
                    vAlpha *= edgeFactor > 0.7 ? edgePulse : corePulse;
                    vAlpha *= edgeFactor > 0.9 ? uCoreIntensity : uGlowIntensity;
                    
                    // Glow factor for fragment shader
                    vGlow = edgeFactor > 0.7 ? 1.5 : 1.0;
                }
            `,
            fragmentShader: `
                varying vec3 vColorOut;
                varying float vAlpha;
                varying float vGlow;
                void main() {
                    float d = distance(gl_PointCoord, vec2(0.5));
                    if(d > 0.5) discard;
                    
                    // Uniform appearance with minimal glow
                    float strength = 1.0 - (d * 1.5);
                    strength = pow(strength, 1.5);
                    
                    // Uniform color without glow variations
                    vec3 glowColor = vColorOut;
                    
                    // No color modifications for uniform appearance
                    // No white core addition
                    
                    // Apply minimal glow
                    glowColor *= vGlow * 0.8;
                    
                    gl_FragColor = vec4(glowColor, strength * vAlpha);
                }
            `,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            transparent: true
        });

        const points = new THREE.Points(geometry, material);
        points.position.y = 25;

        console.log('Enhanced glowing heart created with', count, 'particles');

        return points;
    }

    // 4. MULTIPLE TEXT RINGS WITH ENHANCED EFFECTS
    function createConcentricTextRings() {
        const group = new THREE.Group();

        // Valentine phrases as requested
        const valentineWishes = [
            "Iuuuu emmm",
            "Iuu To LInh",
            "Iuuuu Dit Thuii",
            "Valentine Xinh Dep"
        ];

        console.log('Creating text rings with phrases:', valentineWishes);

        const layers = 4; // Consistent with wishes
        const baseRadius = 40; // Increased base radius for better visibility

        // BASE PARTICLES - Redesigned as "round star" gradient - increased count for denser background
        const baseParticles = createBaseParticles(8000); // Increased from 3000 to 8000 for denser background
        group.add(baseParticles);

        // Create particle flow system
        const flowParticles = createFlowParticles();
        group.add(flowParticles);

        for (let l = 0; l < layers; l++) {
            const radius = baseRadius + l * 8; // Adjusted spacing for better visibility
            const wish = valentineWishes[l];
            const chars = wish.split("");

            const textGroup = new THREE.Group();

            chars.forEach((char, i) => {
                if (char === ' ') return;

                const canvas = document.createElement('canvas');
                const size = 300; // Increased resolution for better visibility
                canvas.width = size; canvas.height = size;
                const ctx = canvas.getContext('2d');

                // Enhanced text styling for better visibility
                ctx.font = 'bold 140px "Quicksand", sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';

                // Multiple glow layers for better visibility
                ctx.shadowColor = '#ff6699';
                ctx.shadowBlur = 50;
                ctx.fillStyle = '#ffffff';
                ctx.fillText(char, size / 2, size / 2);

                // Additional glow layer
                ctx.shadowColor = '#ff99cc';
                ctx.shadowBlur = 30;
                ctx.fillText(char, size / 2, size / 2);

                // Core brightness
                ctx.shadowBlur = 15;
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 3;
                ctx.strokeText(char, size / 2, size / 2);

                const texture = new THREE.CanvasTexture(canvas);

                const material = new THREE.ShaderMaterial({
                    uniforms: {
                        uTime: { value: 0 },
                        uNebulaIntensity: { value: 2.0 }, // Increased intensity
                        uGlowStrength: { value: 5.0 }, // Increased glow
                        uLayer: { value: l },
                        uTotalLayers: { value: layers }
                    },
                    vertexShader: `
                        uniform float uTime;
                        varying vec2 vUv;
                        varying vec3 vPosition;
                        void main() {
                            vUv = uv;
                            vPosition = position;
                            vec3 pos = position;
                            // Enhanced floating motion
                            pos.y += sin(uTime * 2.0 + position.x * 0.3) * 0.3;
                            pos.x += cos(uTime * 1.5 + position.z * 0.2) * 0.2;
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
                        }
                    `,
                    fragmentShader: `
                        uniform sampler2D map;
                        uniform float uTime;
                        uniform float uGlowStrength;
                        varying vec2 vUv;
                        varying vec3 vPosition;
                        void main() {
                            vec4 texColor = texture2D(map, vUv);
                            if (texColor.a < 0.1) discard;
                            // Enhanced pulsing effect
                            float pulse = sin(uTime * 3.0 + vPosition.x * 0.5) * 0.3 + 1.2;
                            gl_FragColor = vec4(texColor.rgb * uGlowStrength * pulse, texColor.a);
                        }
                    `,
                    transparent: true,
                    side: THREE.DoubleSide,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    map: texture
                });

                const plane = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), material); // Increased size
                const angle = (i / chars.length) * Math.PI * 2;
                const x = radius * Math.cos(angle);
                const z = radius * Math.sin(angle);

                // Position text below heart level with slight variation to create floor effect
                plane.position.set(x, -5 + (Math.random() - 0.5) * 4, z);
                plane.rotation.y = -angle + Math.PI / 2;

                // Add slight tilt for better 3D effect
                plane.rotation.x = (Math.random() - 0.5) * 0.2;
                plane.rotation.z = (Math.random() - 0.5) * 0.1;

                textGroup.add(plane);
            });

            // Enhanced rotation speed
            const speed = 0.0005 + (l * 0.0002);
            textGroup.userData = { speed: speed, radius: radius, layer: l };
            group.add(textGroup);
        }

        group.position.y = 0; // Positioned at heart level for better visibility
        console.log('Text rings positioned at heart level (y = 0)');

        // Outer rings implementation
        function createRandomLayeredOuterRings() {
            const outerGroup = new THREE.Group();
            const outerPhrases = valentineWishes;
            const ringCount = 2;

            for (let r = 0; r < ringCount; r++) {
                const radius = 60 + r * 15;
                const phrase = outerPhrases[r % outerPhrases.length];
                const chars = phrase.split('');

                for (let i = 0; i < chars.length; i++) {
                    const canvas = document.createElement('canvas');
                    canvas.width = 128; canvas.height = 128;
                    const ctx = canvas.getContext('2d');
                    ctx.font = 'bold 80px Quicksand';
                    ctx.fillStyle = '#ffffff';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.shadowColor = '#ff4d6d';
                    ctx.shadowBlur = 20;
                    ctx.fillText(chars[i], 64, 64);

                    const texture = new THREE.CanvasTexture(canvas);
                    const material = new THREE.MeshBasicMaterial({
                        map: texture,
                        transparent: true,
                        blending: THREE.AdditiveBlending,
                        side: THREE.DoubleSide,
                        depthWrite: false
                    });

                    const plane = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), material);
                    const angle = (i / chars.length) * Math.PI * 2;
                    plane.position.set(radius * Math.cos(angle), (Math.random() - 0.5) * 10, radius * Math.sin(angle));
                    plane.rotation.y = -angle + Math.PI / 2;
                    plane.userData = { angle, radius, speed: 0.0002 };
                    outerGroup.add(plane);
                }
            }
            outerGroup.position.y = -25;
            return outerGroup;
        }

        group.add(createRandomLayeredOuterRings());
        return group;
    }

    // "Round Star" Circular Background Particles - Moved to bottom as rotating background
    function createBaseParticles(count) {
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        const sizes = [];
        const phases = [];

        // Enhanced gradient colors for better circular effect
        const colorInner = new THREE.Color('#ffffff'); // White center
        const colorMid = new THREE.Color('#ffccdd'); // Light pink
        const colorOuter = new THREE.Color('#ff99bb'); // Medium pink
        const colorEdge = new THREE.Color('#ff6699'); // Pink edge

        // Create multiple layers of particles for denser background effect
        const layerCount = 5; // Multiple layers for depth
        const particlesPerLayer = count / layerCount;

        for (let layer = 0; layer < layerCount; layer++) {
            const layerRadius = 20 + layer * 15; // Different radius for each layer
            const layerHeight = -30 - layer * 5; // Stack layers at bottom

            for (let i = 0; i < particlesPerLayer; i++) {
                // Circular distribution with rotation
                const angle = (i / particlesPerLayer) * Math.PI * 2 + (layer * Math.PI / 4); // Offset each layer
                const radiusVariation = layerRadius + Math.random() * 20; // Add randomness within layer
                const heightVariation = (Math.random() - 0.5) * 3; // Small height variation within layer

                // Position in circular layers at the bottom
                const x = radiusVariation * Math.cos(angle);
                const y = layerHeight + heightVariation; // Positioned at bottom layers
                const z = radiusVariation * Math.sin(angle);

                positions.push(x, y, z);

                // Create radial gradient from center to edge
                const normalizedRadius = (radiusVariation - layerRadius) / 20; // 0 at inner edge, 1 at outer edge
                let color;

                if (normalizedRadius < 0.3) {
                    color = colorInner.clone().lerp(colorMid, normalizedRadius * 3.33);
                } else if (normalizedRadius < 0.6) {
                    color = colorMid.clone().lerp(colorOuter, (normalizedRadius - 0.3) * 3.33);
                } else {
                    color = colorOuter.clone().lerp(colorEdge, (normalizedRadius - 0.6) * 2.5);
                }

                // Fade out particles in back layers
                const layerAlpha = 1.0 - (layer * 0.15); // Back layers more transparent
                color.multiplyScalar(layerAlpha);

                colors.push(color.r, color.g, color.b);

                // Smaller particles for background effect
                const sizeMultiplier = 0.3 + (1.0 - normalizedRadius) * 0.2; // Much smaller sizes
                sizes.push((0.5 + Math.random() * 0.8) * sizeMultiplier); // Smaller base size

                // Add phase for animation
                phases.push(Math.random() * Math.PI * 2);
            }
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
        geometry.setAttribute('phase', new THREE.Float32BufferAttribute(phases, 1));

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 }
            },
            vertexShader: `
                attribute float size;
                attribute vec3 color;
                attribute float phase;
                varying vec3 vColor;
                varying float vAlpha;
                uniform float uTime;
                void main() {
                    vColor = color;
                    vec3 pos = position;
                    
                    // Gentle circular motion
                    float radius = length(pos.xz);
                    float angle = atan(pos.z, pos.x);
                    angle += sin(uTime * 0.5 + phase) * 0.05;
                    
                    pos.x = radius * cos(angle);
                    pos.z = radius * sin(angle);
                    
                    // Gentle floating motion
                    pos.y += sin(uTime * 1.0 + phase) * 0.5;
                    
                    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                    gl_PointSize = size * (300.0 / -mvPosition.z);
                    
                    // Pulsing alpha
                    vAlpha = 0.7 + 0.3 * sin(uTime * 2.0 + phase);
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    float d = distance(gl_PointCoord, vec2(0.5));
                    if(d > 0.5) discard;
                    float strength = 1.0 - (d * 2.0);
                    strength = pow(strength, 2.5); // Softer "round star" edge
                    gl_FragColor = vec4(vColor, strength * vAlpha);
                }
            `,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            transparent: true
        });

        return new THREE.Points(geometry, material);
    }

    // Enhanced swirling particles around rings with more complex patterns
    function createSwirlParticles(radius, count, layer) {
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        const sizes = [];
        const phases = [];
        const speeds = [];

        // Brighter colors for outer rings
        const colorCenter = new THREE.Color(layer < 3 ? '#ff0044' : '#ff3366'); // Brighter pink/red
        const colorEdge = new THREE.Color('#ffffff'); // Pure white edges

        for (let i = 0; i < count; i++) {
            // Position around the ring with more variation
            const r = radius + (Math.random() - 0.5) * 5;
            const theta = Math.random() * Math.PI * 2;

            const x = r * Math.cos(theta);
            const z = r * Math.sin(theta);
            const y = (Math.random() - 0.5) * 2; // More vertical spread

            positions.push(x, y, z);

            // Brighter gradient
            const t = Math.random();
            const color = new THREE.Color().copy(colorCenter).lerp(colorEdge, t * 0.7); // More white
            colors.push(color.r, color.g, color.b);

            sizes.push(Math.random() * 0.8 + 0.4); // Larger particles
            phases.push(Math.random() * Math.PI * 2);
            speeds.push(0.5 + Math.random() * 1.5); // Variable speeds
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
        geometry.setAttribute('phase', new THREE.Float32BufferAttribute(phases, 1));
        geometry.setAttribute('speed', new THREE.Float32BufferAttribute(speeds, 1));

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uRadius: { value: radius },
                uLayer: { value: layer }
            },
            vertexShader: `
                uniform float uTime;
                uniform float uRadius;
                uniform float uLayer;
                attribute float size;
                attribute vec3 color;
                attribute float phase;
                attribute float speed;
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    vColor = color;
                    vec3 pos = position;
                    
                    // Complex multi-layered swirling motion
                    float time = uTime * speed;
                    
                    // Primary swirl
                    float swirlAngle1 = time * 2.0 + phase;
                    float swirlRadius1 = 3.0 * sin(time * 3.0 + phase);
                    
                    // Secondary counter-swirl
                    float swirlAngle2 = -time * 1.5 + phase * 2.0;
                    float swirlRadius2 = 1.5 * cos(time * 2.0 + phase);
                    
                    // Vertical wave motion
                    float waveY = sin(time * 4.0 + phase * 3.0) * 1.5;
                    
                    // Combine motions
                    pos.x += cos(swirlAngle1) * swirlRadius1 + cos(swirlAngle2) * swirlRadius2;
                    pos.z += sin(swirlAngle1) * swirlRadius1 + sin(swirlAngle2) * swirlRadius2;
                    pos.y += waveY;
                    
                    // Add some chaos for outer layers
                    if (uLayer > 3) {
                        pos.x += sin(time * 7.0 + phase) * 0.5;
                        pos.z += cos(time * 5.0 + phase) * 0.5;
                    }
                    
                    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                    gl_Position = projectionMatrix * mvPosition;
                    gl_PointSize = size * (300.0 / -mvPosition.z);
                    
                    // Brightness pulsing based on layer
                    vAlpha = 0.7 + 0.3 * sin(time * 5.0 + phase);
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    float d = distance(gl_PointCoord, vec2(0.5));
                    if(d > 0.5) discard;
                    float strength = 1.0 - (d * 2.0);
                    strength = pow(strength, 2.0);
                    gl_FragColor = vec4(vColor, strength * vAlpha * 0.95); // Increased opacity
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            vertexColors: true
        });

        return new THREE.Points(geometry, material);
    }


    // Enhanced particle flow from outer rings toward inner rings with better nebula interweaving
    function createFlowParticles() {
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        const sizes = [];
        const velocities = [];
        const targets = [];
        const lives = [];
        const phases = [];

        const count = 1200; // Increased number of flow particles
        const colorStart = new THREE.Color('#ff99cc'); // Light pink
        const colorMid = new THREE.Color('#ff6699'); // Medium pink
        const colorEnd = new THREE.Color('#ffffff'); // White

        for (let i = 0; i < count; i++) {
            // Start from outer ring positions with more variety
            const angle = Math.random() * Math.PI * 2;
            const radius = 40 + Math.random() * 20; // Wider start area

            const x = radius * Math.cos(angle);
            const z = radius * Math.sin(angle);
            const y = (Math.random() - 0.5) * 5; // More vertical spread

            positions.push(x, y, z);

            // Enhanced gradient from pink to white with more colors
            const t = Math.random();
            let color;
            if (t < 0.33) {
                color = new THREE.Color().copy(colorStart).lerp(colorMid, t * 3);
            } else if (t < 0.66) {
                color = new THREE.Color().copy(colorMid).lerp(colorEnd, (t - 0.33) * 3);
            } else {
                color = new THREE.Color().copy(colorEnd);
            }
            colors.push(color.r, color.g, color.b);

            sizes.push(Math.random() * 0.8 + 0.3); // Larger particles
            phases.push(Math.random() * Math.PI * 2);

            // Enhanced velocity toward center with more variation
            const speed = 0.02 + Math.random() * 0.04;
            const targetRadius = 10 + Math.random() * 15; // Target inner area
            const targetAngle = angle + (Math.random() - 0.5) * 1.0; // More angle variation

            velocities.push(
                (targetRadius * Math.cos(targetAngle) - x) * speed,
                (Math.random() - 0.5) * 0.2,
                (targetRadius * Math.sin(targetAngle) - z) * speed
            );

            targets.push(targetRadius * Math.cos(targetAngle), y, targetRadius * Math.sin(targetAngle));
            lives.push(1.0); // Full life
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
        geometry.setAttribute('velocity', new THREE.Float32BufferAttribute(velocities, 3));
        geometry.setAttribute('target', new THREE.Float32BufferAttribute(targets, 3));
        geometry.setAttribute('life', new THREE.Float32BufferAttribute(lives, 1));
        geometry.setAttribute('phase', new THREE.Float32BufferAttribute(phases, 1));

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 }
            },
            vertexShader: `
                uniform float uTime;
                attribute float size;
                attribute vec3 color;
                attribute vec3 velocity;
                attribute vec3 target;
                attribute float life;
                attribute float phase;
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    vColor = color;
                    vAlpha = life;
                    
                    vec3 pos = position;
                    
                    // Enhanced movement toward target with complex swirling
                    float t = min(uTime * 0.2, 1.0);
                    vec3 targetPos = mix(position, target, t);
                    
                    // Add complex spiral motion with multiple frequencies
                    float spiralAngle1 = uTime * 5.0 + life * 10.0 + phase;
                    float spiralAngle2 = uTime * 3.0 - life * 5.0 + phase * 2.0;
                    float spiralRadius1 = (1.0 - t) * 3.0;
                    float spiralRadius2 = (1.0 - t) * 1.5;
                    
                    targetPos.x += cos(spiralAngle1) * spiralRadius1 + cos(spiralAngle2) * spiralRadius2;
                    targetPos.z += sin(spiralAngle1) * spiralRadius1 + sin(spiralAngle2) * spiralRadius2;
                    
                    // Add vertical wave motion
                    targetPos.y += sin(uTime * 4.0 + phase * 3.0) * (1.0 - t) * 2.0;
                    
                    pos = targetPos;
                    
                    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                    gl_Position = projectionMatrix * mvPosition;
                    gl_PointSize = size * (300.0 / -mvPosition.z) * (0.5 + life * 0.5);
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    float d = distance(gl_PointCoord, vec2(0.5));
                    if(d > 0.5) discard;
                    float strength = 1.0 - (d * 2.0);
                    strength = pow(strength, 2.0);
                    gl_FragColor = vec4(vColor, strength * vAlpha * 0.95); // Increased opacity
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            vertexColors: true
        });

        const points = new THREE.Points(geometry, material);
        points.userData = { isFlowParticles: true };
        return points;
    }

    function getDiscTexture() {
        if (window.discTex) return window.discTex;
        const canvas = document.createElement('canvas');
        canvas.width = 32; canvas.height = 32;
        const ctx = canvas.getContext('2d');
        const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 32, 32);
        window.discTex = new THREE.CanvasTexture(canvas);
        return window.discTex;
    }

    // 5. STARFIELD (Unchanged, maybe clearer)
    function createStars() {
        const count = 4000;
        const geom = new THREE.BufferGeometry();
        const pos = [];
        const sizes = [];
        for (let i = 0; i < count; i++) {
            pos.push((Math.random() - 0.5) * 1000, (Math.random() - 0.5) * 1000, (Math.random() - 0.5) * 1000);
            sizes.push(Math.random() * 2);
        }
        geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geom.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));

        const mat = new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 } },
            vertexShader: `
                uniform float uTime;
                attribute float size;
                void main() {
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    gl_Position = projectionMatrix * mvPosition;
                    float twinkle = 0.5 + 0.5 * sin(uTime * 3.0 + position.x);
                    gl_PointSize = size * twinkle;
                }
            `,
            fragmentShader: `
                void main() {
                    float d = distance(gl_PointCoord, vec2(0.5));
                    if(d > 0.5) discard;
                    gl_FragColor = vec4(1.0, 1.0, 1.0, 0.8 * (1.0 - d*2.0));
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        return new THREE.Points(geom, mat);
    }

    // ENHANCED NEBULA GRADIENT BACKGROUND FOR CINEMATIC CONTRAST
    function createNebulaBackground() {
        const geometry = new THREE.SphereGeometry(150, 64, 64); // Larger sphere for more prominent background
        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uColor1: { value: new THREE.Color('#1a0033') }, // Deep purple-black
                uColor2: { value: new THREE.Color('#ff1a66') }, // Vibrant pink
                uColor3: { value: new THREE.Color('#ff66cc') }, // Light pink
                uColor4: { value: new THREE.Color('#ff0044') }, // Hot pink
                uColor5: { value: new THREE.Color('#330066') }, // Dark purple
                uColor6: { value: new THREE.Color('#ff99ff') }  // Bright pink-white
            },
            vertexShader: `
                varying vec3 vPosition;
                varying float vNoise;
                varying vec2 vUv;
                uniform float uTime;
                
                // Improved noise function
                float hash(vec2 p) {
                    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
                }
                
                float noise(vec2 p) {
                    vec2 i = floor(p);
                    vec2 f = fract(p);
                    float a = hash(i);
                    float b = hash(i + vec2(1.0, 0.0));
                    float c = hash(i + vec2(0.0, 1.0));
                    float d = hash(i + vec2(1.0, 1.0));
                    vec2 u = f * f * (3.0 - 2.0 * f);
                    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
                }
                
                void main() {
                    vPosition = position;
                    vUv = uv;
                    
                    // More complex noise with multiple octaves
                    vec2 uv1 = vec2(position.x * 0.01, position.z * 0.01 + uTime * 0.03);
                    vec2 uv2 = vec2(position.x * 0.02, position.z * 0.02 + uTime * 0.05);
                    vec2 uv3 = vec2(position.x * 0.04, position.z * 0.04 + uTime * 0.07);
                    
                    float n1 = noise(uv1) * 0.5;
                    float n2 = noise(uv2) * 0.25;
                    float n3 = noise(uv3) * 0.125;
                    
                    vNoise = n1 + n2 + n3;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec3 vPosition;
                varying float vNoise;
                varying vec2 vUv;
                uniform float uTime;
                uniform vec3 uColor1;
                uniform vec3 uColor2;
                uniform vec3 uColor3;
                uniform vec3 uColor4;
                uniform vec3 uColor5;
                uniform vec3 uColor6;
                
                void main() {
                    float dist = length(vPosition);
                    float heightFactor = smoothstep(-150.0, 0.0, vPosition.y);
                    
                    // Enhanced cinematic color gradients with deeper blacks
                    vec3 colorA = mix(uColor1, uColor2, heightFactor);
                    vec3 colorB = mix(uColor3, uColor4, vNoise);
                    vec3 colorC = mix(uColor5, uColor6, sin(uTime * 0.1 + dist * 0.05) * 0.5 + 0.5);
                    
                    // Enhanced blending for dreamy atmosphere
                    vec3 finalColor = mix(colorA, colorB, 0.4 + 0.4 * sin(uTime * 0.2 + dist * 0.1));
                    finalColor = mix(finalColor, colorC, 0.2 + 0.3 * cos(uTime * 0.15 + vNoise * 3.0));
                    
                    // Enhanced nebula wisps for smooth light diffusion
                    float wisp1 = sin(vPosition.x * 0.03 + uTime * 0.2) * cos(vPosition.z * 0.03 + uTime * 0.15);
                    float wisp2 = sin(vPosition.x * 0.06 - uTime * 0.1) * cos(vPosition.z * 0.05 + uTime * 0.2);
                    float wisp3 = sin(vPosition.y * 0.05 + uTime * 0.08) * cos(dist * 0.03 - uTime * 0.15);
                    
                    // Enhanced pink glow for romantic atmosphere
                    finalColor += vec3(0.2, 0.05, 0.15) * wisp1 * wisp1;
                    finalColor += vec3(0.15, 0.03, 0.1) * wisp2 * wisp2;
                    finalColor += vec3(0.1, 0.08, 0.12) * wisp3 * wisp3;
                    
                    // Enhanced heart-shaped glow with more intensity
                    float heartGlow = 1.0 - smoothstep(0.0, 50.0, dist);
                    heartGlow *= sin(uTime * 2.5) * 0.15 + 0.85;
                    finalColor += vec3(0.4, 0.15, 0.25) * heartGlow;
                    
                    // Reduced opacity for deeper black cinematic contrast
                    float alpha = 0.15 + 0.1 * vNoise;
                    alpha *= smoothstep(120.0, 90.0, dist);
                    alpha = min(alpha, 0.4); // Lower maximum opacity for darker background
                    
                    gl_FragColor = vec4(finalColor, alpha);
                }
            `,
            transparent: true,
            side: THREE.BackSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const nebula = new THREE.Mesh(geometry, material);
        nebula.position.y = -30;
        nebula.rotation.x = Math.PI / 2;
        return nebula;
    }


    // SPARKLE DUST AROUND HEART
    function createSparkleDust() {
        const geometry = new THREE.BufferGeometry();
        const count = 3000; // Number of sparkle particles
        const positions = [];
        const colors = [];
        const sizes = [];
        const phases = [];

        for (let i = 0; i < count; i++) {
            // Position in sphere around heart
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const radius = 40 + Math.random() * 30; // Around heart area

            const x = radius * Math.sin(phi) * Math.cos(theta);
            const y = radius * Math.sin(phi) * Math.sin(theta) + 25; // Offset to heart level
            const z = radius * Math.cos(phi);

            positions.push(x, y, z);

            // White to light pink colors for sparkles
            const t = Math.random();
            const color = new THREE.Color().lerpColors(
                new THREE.Color('#ffffff'), // White
                new THREE.Color('#ffccff'), // Light pink
                t
            );
            colors.push(color.r, color.g, color.b);

            sizes.push(Math.random() * 0.8 + 0.2);
            phases.push(Math.random() * Math.PI * 2);
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
        geometry.setAttribute('phase', new THREE.Float32BufferAttribute(phases, 1));

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 }
            },
            vertexShader: `
                uniform float uTime;
                attribute float size;
                attribute vec3 color;
                attribute float phase;
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    vColor = color;
                    vec3 pos = position;
                    
                    // Gentle floating motion
                    pos.x += sin(uTime * 1.5 + phase) * 0.5;
                    pos.y += cos(uTime * 2.0 + phase) * 0.3;
                    pos.z += sin(uTime * 1.8 + phase) * 0.4;
                    
                    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                    gl_Position = projectionMatrix * mvPosition;
                    gl_PointSize = size * (200.0 / -mvPosition.z);
                    
                    // Twinkling effect
                    vAlpha = 0.3 + 0.7 * abs(sin(uTime * 3.0 + phase));
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    float d = distance(gl_PointCoord, vec2(0.5));
                    if(d > 0.5) discard;
                    
                    // Sharp sparkle with bright center
                    float strength = 1.0 - (d * 2.0);
                    strength = pow(strength, 3.0);
                    
                    // Enhanced sparkle effect
                    float sparkle = pow(strength, 2.0) * 2.0;
                    
                    gl_FragColor = vec4(vColor, sparkle * vAlpha);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            vertexColors: true
        });

        return new THREE.Points(geometry, material);
    }

    // SMALL HEARTS SHOOTING FROM LARGE HEART BORDER
    function createSmallHearts() {
        const group = new THREE.Group();

        // Create reusable heart texture
        const canvas = document.createElement('canvas');
        const size = 128;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Draw heart emoji with glow
        ctx.font = 'bold 60px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Add glow effect
        ctx.shadowColor = '#ff6699';
        ctx.shadowBlur = 20;
        ctx.fillStyle = '#ff6699';
        ctx.fillText('❤️', size / 2, size / 2);

        const heartTexture = new THREE.CanvasTexture(canvas);

        // Create material for small hearts
        const heartMaterial = new THREE.MeshBasicMaterial({
            map: heartTexture,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
        });

        // Store for spawning hearts
        group.userData = {
            heartMaterial: heartMaterial,
            hearts: [],
            lastSpawnTime: 0,
            spawnInterval: 0.2 // Spawn every 0.2 seconds
        };

        return group;
    }

    // Function to spawn a single heart from the large heart border
    function spawnHeartFromBorder(group, time) {
        const userData = group.userData;

        // Check if it's time to spawn a new heart
        if (time - userData.lastSpawnTime < userData.spawnInterval) return;

        userData.lastSpawnTime = time;

        // Create new heart mesh
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), userData.heartMaterial);

        // Generate random position on heart border
        const t = Math.random() * Math.PI * 2;
        let x = 16 * Math.pow(Math.sin(t), 3);
        let y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);

        // Scale to match the large heart
        const scale = 2.5;
        x *= scale;
        y *= scale;

        // Add some randomness to the border position
        x += (Math.random() - 0.5) * 2;
        y += (Math.random() - 0.5) * 2;

        // Position at heart border
        plane.position.set(x, y + 25, (Math.random() - 0.5) * 10);

        // Calculate shoot direction (outward from center)
        const angle = Math.atan2(y, x);
        const shootSpeed = 0.5 + Math.random() * 0.5;

        // Store animation parameters
        plane.userData = {
            velocity: {
                x: Math.cos(angle) * shootSpeed,
                y: Math.sin(angle) * shootSpeed + (Math.random() - 0.5) * 0.3,
                z: (Math.random() - 0.5) * 0.3
            },
            life: 1.0,
            maxLife: 3.0 + Math.random() * 2.0, // Live for 3-5 seconds
            rotationSpeed: (Math.random() - 0.5) * 0.1,
            scale: 0.5 + Math.random() * 0.5
        };

        group.add(plane);
        userData.hearts.push(plane);
    }

    // BUILD SCENE
    const mainGroup = new THREE.Group();
    scene.add(mainGroup);

    // Keep background transparent
    scene.background = null;
    scene.fog = null;

    const nebulaBackground = createNebulaBackground();
    scene.add(nebulaBackground);

    const heart = createHeart();
    mainGroup.add(heart);

    // Add small hearts floating around the large heart
    const smallHearts = createSmallHearts();
    mainGroup.add(smallHearts); // Add to mainGroup instead of scene

    // Add sparkle dust
    const sparkleDust = createSparkleDust();
    scene.add(sparkleDust);

    // Remove text rings - keeping only the heart
    // const textRingGroup = createConcentricTextRings();
    // mainGroup.add(textRingGroup);

    // Add debug info
    console.log('Text rings removed - keeping only heart');

    const risingTextParticles = createRisingTextParticles();
    scene.add(risingTextParticles);

    const stars = createStars();
    scene.add(stars);

    // Initialize floating hearts and love messages
    initFloatingHearts();

    // FLOATING EMBERS (Text + Particles "Soot")
    const floatingNodes = [];

    // TEXT PARTICLES THAT RISE FROM BACKGROUND TO HEART
    function createRisingTextParticles() {
        const group = new THREE.Group();

        // Valentine words for rising particles
        const valentineWords = [
            "LOVE", "TÌNH YÊU", "VALENTINE", "SWEET", "HEART",
            "ROMANCE", "KISSES", "HUGS", "FOREVER", "ALWAYS",
            "YÊU", "THƯƠNG", "ANH", "EM", "MÃI MÃI"
        ];

        // Create text particles that rise from background
        for (let i = 0; i < 50; i++) {
            const word = valentineWords[Math.floor(Math.random() * valentineWords.length)];

            // Create canvas for text
            const canvas = document.createElement('canvas');
            const size = 64;
            canvas.width = size; canvas.height = size;
            const ctx = canvas.getContext('2d');

            // Text styling
            ctx.font = 'bold 24px Quicksand';
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // Add glow effect
            ctx.shadowColor = '#ff99cc';
            ctx.shadowBlur = 10;
            ctx.fillText(word, size / 2, size / 2);

            const texture = new THREE.CanvasTexture(canvas);

            const material = new THREE.ShaderMaterial({
                uniforms: {
                    uTime: { value: 0 },
                    uRiseSpeed: { value: 0.5 + Math.random() * 0.5 },
                    uStartY: { value: -40 - Math.random() * 20 },
                    uTargetY: { value: 20 + Math.random() * 10 }
                },
                vertexShader: `
                    uniform float uTime;
                    uniform float uRiseSpeed;
                    uniform float uStartY;
                    uniform float uTargetY;
                    varying vec2 vUv;
                    varying float vProgress;
                    void main() {
                        vUv = uv;
                        
                        // Calculate rising progress
                        float progress = mod(uTime * uRiseSpeed, 10.0) / 10.0;
                        vProgress = progress;
                        
                        // Position interpolation from start to target
                        vec3 pos = position;
                        pos.y = mix(uStartY, uTargetY, progress);
                        
                        // Add slight horizontal drift
                        pos.x += sin(uTime * 2.0 + position.x) * 0.5;
                        pos.z += cos(uTime * 1.5 + position.z) * 0.5;
                        
                        // Fade in and out
                        float fadeIn = smoothstep(0.0, 0.1, progress);
                        float fadeOut = smoothstep(0.9, 1.0, progress);
                        float alpha = fadeIn * fadeOut;
                        
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
                    }
                `,
                fragmentShader: `
                    uniform sampler2D map;
                    uniform float uTime;
                    varying vec2 vUv;
                    varying float vProgress;
                    void main() {
                        vec4 texColor = texture2D(map, vUv);
                        
                        // Pulsing glow effect
                        float glow = sin(uTime * 4.0) * 0.2 + 0.8;
                        
                        // Fade in and out
                        float fadeIn = smoothstep(0.0, 0.1, vProgress);
                        float fadeOut = smoothstep(0.9, 1.0, vProgress);
                        float alpha = texColor.a * fadeIn * fadeOut * glow;
                        
                        gl_FragColor = vec4(texColor.rgb, alpha);
                    }
                `,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                map: texture
            });

            const plane = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), material);

            // Random starting position at bottom
            plane.position.set(
                (Math.random() - 0.5) * 60,
                -40 - Math.random() * 20,
                (Math.random() - 0.5) * 60
            );

            // Random rotation
            plane.rotation.y = Math.random() * Math.PI * 2;
            plane.rotation.z = (Math.random() - 0.5) * 0.2;

            group.add(plane);
        }

        return group;
    }

    function spawnFloatingEmber() {
        // Source from rings
        const rings = textRingGroup.children.filter(c => c.type === 'Group');
        if (rings.length === 0) return;

        const randomRing = rings[Math.floor(Math.random() * rings.length)];
        // Chance to spawn TEXT or just PARTICLE CLUMP
        const isText = Math.random() > 0.5;

        const container = new THREE.Group();
        let sourcePos = new THREE.Vector3();

        if (isText && randomRing.children.length > 0) {
            const original = randomRing.children[Math.floor(Math.random() * randomRing.children.length)];
            const textMesh = original.clone();
            textMesh.material = original.material.clone();
            textMesh.position.set(0, 0, 0);
            container.add(textMesh);

            original.updateWorldMatrix(true, false);
            original.getWorldPosition(sourcePos);

            // Orientation
            container.rotation.y = Math.atan2(sourcePos.x, sourcePos.z) + Math.PI;
        } else {
            // Random position in ring band
            const r = 16 + Math.random() * 15;
            const theta = Math.random() * Math.PI * 2;
            sourcePos.set(r * Math.cos(theta), -20, r * Math.sin(theta));
        }

        container.position.copy(sourcePos);

        // Add "Soot" Particles (Muội than)
        // Small, dark/red/glowy particles trailing
        const pCount = 5 + Math.floor(Math.random() * 10);
        const pGeo = new THREE.BufferGeometry();
        const pPos = [];
        const pSizes = [];
        for (let i = 0; i < pCount; i++) {
            pPos.push((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2);
            pSizes.push(Math.random() * 0.4 + 0.2); // Bigger soot
        }
        pGeo.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
        pGeo.setAttribute('size', new THREE.Float32BufferAttribute(pSizes, 1));

        const pMat = new THREE.PointsMaterial({
            color: new THREE.Color('#ff3333'), size: 0.5, transparent: true, opacity: 0.8,
            blending: THREE.AdditiveBlending, depthWrite: false, map: getDiscTexture()
        });
        const particles = new THREE.Points(pGeo, pMat);
        container.add(particles);

        // Target: Heart Bottom/Tail (~ y = 0 to 5)
        const target = new THREE.Vector3(
            (Math.random() - 0.5) * 5,
            2 + Math.random() * 5,
            (Math.random() - 0.5) * 5
        );

        // Velocity (Upwards drift)
        const speed = 0.02 + Math.random() * 0.03;

        scene.add(container);

        floatingNodes.push({
            mesh: container,
            velocity: new THREE.Vector3(0, speed, 0), // Base up
            target: target,
            swayOffset: Math.random() * 100,
            life: 1.0,
            isText: isText
        });
    }

    // LOOP
    const clock = new THREE.Clock();
    const mouse = { x: 0, y: 0 };
    window.addEventListener('mousemove', (e) => {
        mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    function animate() {
        requestAnimationFrame(animate);
        const t = clock.getElapsedTime();

        heart.material.uniforms.uTime.value = t;
        stars.material.uniforms.uTime.value = t;

        // Spawn new hearts from border and update existing ones
        if (smallHearts && smallHearts.userData) {
            // Spawn new hearts
            spawnHeartFromBorder(smallHearts, t);

            // Update existing hearts
            const userData = smallHearts.userData;
            for (let i = userData.hearts.length - 1; i >= 0; i--) {
                const heart = userData.hearts[i];
                const heartData = heart.userData;

                // Update position
                heart.position.x += heartData.velocity.x;
                heart.position.y += heartData.velocity.y;
                heart.position.z += heartData.velocity.z;

                // Update rotation
                heart.rotation.z += heartData.rotationSpeed;

                // Update life
                heartData.life -= 0.016; // Assuming 60fps

                // Fade out based on life
                if (heart.material) {
                    heart.material.opacity = Math.max(0, heartData.life / heartData.maxLife);
                }

                // Update scale (grow then shrink)
                const lifeRatio = heartData.life / heartData.maxLife;
                const scale = heartData.scale * (lifeRatio < 0.5 ? lifeRatio * 2 : (1 - lifeRatio) * 2);
                heart.scale.set(scale, scale, scale);

                // Make heart face camera
                heart.lookAt(camera.position);

                // Remove dead hearts
                if (heartData.life <= 0) {
                    smallHearts.remove(heart);
                    userData.hearts.splice(i, 1);
                }
            }
        }

        // Update sparkle dust
        if (sparkleDust && sparkleDust.material && sparkleDust.material.uniforms) {
            sparkleDust.material.uniforms.uTime.value = t;
        }

        // Animations - No heart rotation
        // heart.rotation.y = t * 0.05; // Disabled auto-rotation

        // Update nebula background time uniform
        if (nebulaBackground && nebulaBackground.material && nebulaBackground.material.uniforms) {
            nebulaBackground.material.uniforms.uTime.value = t;
        }

        // Text rings removed - no rotation animation needed

        // Update rising text particles
        if (risingTextParticles && risingTextParticles.children) {
            risingTextParticles.children.forEach(child => {
                if (child.material && child.material.uniforms) {
                    child.material.uniforms.uTime.value = t;
                }
            });
        }

        // Spawn Embers
        if (Math.random() < 0.1) { // Frequent "soot"
            spawnFloatingEmber();
        }

        // Update Embers
        for (let i = floatingNodes.length - 1; i >= 0; i--) {
            const node = floatingNodes[i];

            // Rise
            node.mesh.position.y += node.velocity.y;

            // Sway towards heart center X/Z
            const driftX = Math.sin(t * 2.0 + node.swayOffset) * 0.02;
            const driftZ = Math.cos(t * 1.5 + node.swayOffset) * 0.02;

            // Attraction to center (Heart Tail)
            node.mesh.position.x += (0 - node.mesh.position.x) * 0.005 + driftX;
            node.mesh.position.z += (0 - node.mesh.position.z) * 0.005 + driftZ;

            // Fade
            node.life -= 0.005;

            // Traverse to fade opacity
            node.mesh.traverse(c => {
                if (c.material) c.material.opacity = node.life;
            });

            if (node.life <= 0 || node.mesh.position.y > 10) {
                scene.remove(node.mesh);
                floatingNodes.splice(i, 1);
            }
        }

        // Sway Camera
        camera.position.x += (mouse.x * 2 - camera.position.x) * 0.05;
        camera.position.y += (mouse.y * 2 + 10 - camera.position.y) * 0.05;
        camera.lookAt(0, 0, 0);

        controls.update();
        composer.render();
    }
    animate();

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        composer.setSize(window.innerWidth, window.innerHeight);
    });

    // Touch optimizations for iPhone X
    if ('ontouchstart' in window) {
        // Prevent default touch behaviors
        document.addEventListener('touchmove', (e) => {
            if (e.target.closest('#canvas-container')) {
                e.preventDefault();
            }
        }, { passive: false });

        // Optimize touch performance
        renderer.domElement.style.touchAction = 'none';

        // Handle orientation change for iPhone X
        window.addEventListener('orientationchange', () => {
            setTimeout(() => {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
                composer.setSize(window.innerWidth, window.innerHeight);
            }, 100);
        });
    }
}

// Floating Hearts and Love Messages Functionality
function initFloatingHearts() {
    const loveMessages = [
        "I love you more than words can say",
        "You make my heart skip a beat",
        "Forever and always, my love",
        "You are my sunshine on a cloudy day",
        "Every moment with you is precious",
        "My heart belongs to you",
        "You complete me",
        "Love you to the moon and back",
        "You're the best thing in my life",
        "My love for you grows stronger each day"
    ];

    let messageIndex = 0;

    // Function to create floating heart around the big heart
    function createFloatingHeart() {
        const heart = document.createElement('div');
        heart.className = 'floating-heart';
        heart.textContent = '❤️';

        // Get viewport dimensions
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        // Create hearts in a circular pattern around the center
        const centerX = viewportWidth / 2;
        const centerY = viewportHeight / 2;

        // Random angle for circular distribution
        const angle = Math.random() * Math.PI * 2;

        // Distance from center (creating a ring around the big heart)
        const minDistance = Math.min(viewportWidth, viewportHeight) * 0.15;
        const maxDistance = Math.min(viewportWidth, viewportHeight) * 0.35;
        const distance = minDistance + Math.random() * (maxDistance - minDistance);

        // Calculate starting position (around the big heart)
        const startX = centerX + Math.cos(angle) * distance;
        const startY = centerY + Math.sin(angle) * distance;

        // Calculate floating path (gentle drift)
        const floatAngle = angle + (Math.random() - 0.5) * Math.PI / 2;
        const floatDistance = 50 + Math.random() * 100;
        const midX = Math.cos(floatAngle) * floatDistance;
        const midY = Math.sin(floatAngle) * floatDistance;
        const endX = Math.cos(angle + Math.PI) * (distance * 0.5);
        const endY = Math.sin(angle + Math.PI) * (distance * 0.5);

        heart.style.left = startX + 'px';
        heart.style.top = startY + 'px';
        heart.style.setProperty('--mid-x', `${midX}px`);
        heart.style.setProperty('--mid-y', `${midY}px`);
        heart.style.setProperty('--end-x', `${endX}px`);
        heart.style.setProperty('--end-y', `${endY}px`);

        // Random size variation
        const scale = 0.5 + Math.random() * 0.8;
        heart.style.fontSize = `${14 * scale}px`;

        document.body.appendChild(heart);

        // Remove heart after animation
        setTimeout(() => {
            heart.remove();
        }, 4000);
    }

    // Function to show love message
    function showLoveMessage() {
        const messagesContainer = document.getElementById('loveMessages');
        const message = document.createElement('div');
        message.className = 'love-message';
        message.textContent = loveMessages[messageIndex];

        messagesContainer.innerHTML = ''; // Clear previous message
        messagesContainer.appendChild(message);

        messageIndex = (messageIndex + 1) % loveMessages.length;

        // Remove message after animation
        setTimeout(() => {
            message.remove();
        }, 4000);
    }

    // Create floating hearts continuously
    function createHeartBurst() {
        // Create multiple hearts at once for a burst effect
        const heartCount = 3 + Math.floor(Math.random() * 5);
        for (let i = 0; i < heartCount; i++) {
            setTimeout(() => createFloatingHeart(), i * 200);
        }
    }

    // Start creating floating hearts
    createHeartBurst();
    setInterval(createHeartBurst, 2000 + Math.random() * 1000);

}

