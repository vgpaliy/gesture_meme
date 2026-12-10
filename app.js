import {
  GestureRecognizer,
  FilesetResolver
} from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';

const video = document.getElementById('webcam');
const btnCamara = document.getElementById('btn-camara');
const statusGesto = document.getElementById('status-gesto');
const memeImg = document.getElementById('meme-img');
const placeholderText = document.querySelector('.placeholder-text');

// Mapa de gestos -> rutas de imágenes
const GESTOS_IMAGENES = {
  Closed_Fist: 'source/img/cat_hand_3.png',
  Thumb_Up: 'source/img/cat_hand_4.png',
  Pointing_Up: 'source/img/cat_hand_5.png'
};

// Cargamos el sonido una sola vez
const sonidoFah = new Audio('source/sound/fah.mp3');

let gestureRecognizer = null;
let ultimoTiempoVideo = -1;
let gestoActual = null; // Para controlar que el sonido solo salte al cambiar de imagen

// 1. Inicializar el modelo de MediaPipe al cargar la página
async function inicializarModelo() {
  btnCamara.disabled = true;
  btnCamara.textContent = 'Cargando modelo IA...';

  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
  );

  gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
      delegate: 'GPU'
    },
    runningMode: 'VIDEO'
  });

  btnCamara.disabled = false;
  btnCamara.textContent = 'Encender cámara';
}

// 2. Encender la webcam y empezar a analizar frames
async function encenderCamara() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 },
      audio: false
    });

    video.srcObject = stream;
    btnCamara.textContent = 'Cámara activa';
    btnCamara.disabled = true;

    video.addEventListener('loadeddata', predecirGestos);
  } catch (error) {
    console.error('Error al acceder a la webcam:', error);
    alert('No se pudo encender la cámara. Comprueba los permisos.');
  }
}

// 3. Bucle continuo de detección de gestos
function predecirGestos() {
  if (video.currentTime !== ultimoTiempoVideo) {
    ultimoTiempoVideo = video.currentTime;
    const resultados = gestureRecognizer.recognizeForVideo(video, performance.now());

    if (resultados.gestures.length > 0) {
      const gestoDetectado = resultados.gestures[0][0].categoryName;
      statusGesto.textContent = `Gesto: ${gestoDetectado}`;

      if (GESTOS_IMAGENES[gestoDetectado]) {
        // Si es un gesto nuevo distinto al que ya estaba en pantalla
        if (gestoActual !== gestoDetectado) {
          gestoActual = gestoDetectado;
          memeImg.src = GESTOS_IMAGENES[gestoDetectado];
          memeImg.hidden = false;
          placeholderText.hidden = true;

          // Reiniciamos el audio al segundo 0 y lo reproducimos
          sonidoFah.currentTime = 0;
          sonidoFah.play();
        }
      } else {
        gestoActual = null;
        memeImg.hidden = true;
        placeholderText.hidden = false;
      }
    } else {
      gestoActual = null;
      statusGesto.textContent = 'Gesto: Ninguno';
      memeImg.hidden = true;
      placeholderText.hidden = false;
    }
  }

  requestAnimationFrame(predecirGestos);
}

btnCamara.addEventListener('click', encenderCamara);
inicializarModelo();