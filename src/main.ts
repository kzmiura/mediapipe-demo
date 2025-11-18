import {
  HandLandmarker,
  FilesetResolver,
  type HandLandmarkerResult,
  DrawingUtils,
} from '@mediapipe/tasks-vision'


document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div style="position: relative;">
    <video id="webcam" style="position: absolute; transform: rotateY(180deg)" autoplay playinline></video>
    <canvas id="output_canvas" style="position: absolute; left: 0; top: 0; transform: rotateY(180deg)"></canvas>
  </div>
  `

let handLandmarker: HandLandmarker

async function createHandLandmarker() {
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm",
  )
  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    numHands: 2,
  })
}
createHandLandmarker()

const video = document.getElementById("webcam") as HTMLVideoElement
const canvasElement = document.getElementById(
  "output_canvas",
) as HTMLCanvasElement
const canvasCtx = canvasElement.getContext("2d")
const drawingUtils = new DrawingUtils(canvasCtx!)

navigator.mediaDevices.getUserMedia({ video: true }).then((stream) => {
  video.srcObject = stream
  video.addEventListener("loadeddata", predictWebcam)
})

let lastVideoTime = -1
let results: HandLandmarkerResult
console.log(video)

async function predictWebcam() {
  canvasElement.style.width = `${video.videoWidth}`
  canvasElement.style.height = `${video.videoHeight}`
  canvasElement.width = video.videoWidth
  canvasElement.height = video.videoHeight

  let startTimeMs = performance.now()
  if (lastVideoTime !== video.currentTime) {
    lastVideoTime = video.currentTime
    results = handLandmarker.detectForVideo(video, startTimeMs)
  }
  canvasCtx?.save()
  canvasCtx?.clearRect(0, 0, canvasElement.width, canvasElement.height)
  if (results.landmarks) {
    for (let landmarks of results.landmarks) {
      drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, {
        color: "#00FF00",
        lineWidth: 5,
      })
      drawingUtils.drawLandmarks(landmarks, { color: "#FF0000", lineWidth: 2 })
    }
  }
  canvasCtx?.restore()

  window.requestAnimationFrame(predictWebcam)
}
