//Here is a video demonstration of how the project works: https://youtu.be/tc8uLRPVC0E

let video;
let tracker;
let eyes = [];
let currentMandala = 1;
let redDetected = false;
let font1;
let SerialScreen;
let RedScreen;

function preload() {
  font1 = loadFont('SyneFont.ttf');
  SerialScreen = loadImage('SerialScreen.png');
  RedScreen = loadImage('RedScreen.png');
}

async function setup() {
  createCanvas(windowWidth, windowHeight);

  let devices = await navigator.mediaDevices.enumerateDevices();
  let videoDevices = devices.filter(device => device.kind === 'videoinput');
  console.log("Available video devices:", videoDevices);

  let constraints = {
    video: {
      deviceId: videoDevices[1]?.deviceId || videoDevices[0].deviceId 
    }
  };

  video = createCapture(constraints);
  video.size(640, 480);
  video.hide();

  tracker = new clm.tracker();
  tracker.init();
  tracker.start(video.elt);

  angleMode(DEGREES);
}

// Handle resizing the canvas when the window size changes
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}


function draw() {
  if (!serialActive) {
    image(SerialScreen, 0, 0);
    return;
  }

  if (!redDetected) {
    image(RedScreen, 0, 0);
    detectRed(video);
    return;
  }

  background("black");

  if (currentMandala === 1) {
    drawFirstMandala();
  } else if (currentMandala === 2) {
    drawSecondMandala();
  }
}


async function keyPressed() {
  if (key === " ") {
    await setUpSerial(); 
  }
  if (key === "f") {
    let fs = fullscreen();
    fullscreen(!fs);
  }
}
let rotationAngle = 0; 
let numPetals = 10; 

function drawFirstMandala() {
  push();
  translate(width / 2, height / 2); 
  rotationAngle += 1; 
  rotate(rotationAngle); 

  let positions = tracker.getCurrentPosition();
  if (positions && positions.length > 0) {
    let leftEye = extractEye(positions, 23, 24, 26, 25);
    let rightEye = extractEye(positions, 28, 29, 31, 30);

    if (leftEye && rightEye) {
      eyes = [leftEye, rightEye];

      for (let row = 1; row <= 2; row++) {
        let radius = row * 140; 
        let petals = numPetals * row; 

        for (let i = 0; i < petals; i++) {
          push();
          rotate((360 / petals) * i); 
          translate(radius, 0); 

          let eyeSpacing = 70; 
          for (let j = 0; j < eyes.length; j++) {
            let eyeImage = eyes[j];
            if (eyeImage) {
              drawMaskedEllipse(eyeImage, (j - 0.5) * eyeSpacing, 0, 60, 60); 
            }
          }
          pop();
        }
      }
    }
  }
  pop();
}


function drawSecondMandala() {
  
  let positions = tracker.getCurrentPosition();
  if (positions && positions.length > 0) {
    let leftEye = extractEye(positions, 23, 24, 26, 25);
    let rightEye = extractEye(positions, 28, 29, 31, 30);

    if (leftEye && rightEye) {
      eyes = [leftEye, rightEye];
      let rows = 2;
      let cols = 3;
      let eyeWidth = width / 2;
      let eyeHeight = height / 2;
      let spacingX = width / (cols + 1);
      let spacingY = height / (rows + 1);

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          let x = spacingX * (col + 1);
          let y = spacingY * (row + 1);

          let eyeIndex = (row * cols + col) % eyes.length;
          let eyeImage = eyes[eyeIndex];

          if (eyeImage) {
            push();
            translate(x, y);

            let rotationSpeed = (row + 1) * (col + 1) * 0.5;
            let rotationDirection = col % 2 === 0 ? 1 : -1;
            rotate(frameCount * rotationSpeed * rotationDirection);

            drawMaskedEllipse(eyeImage, 0, 0, eyeWidth, eyeHeight);
            pop();
          }
        }
      }
    }
  }
}

function detectRed(video) {
  video.loadPixels();
  let redThreshold = 250;
  let sensitivity = 10;
  for (let y = 0; y < video.height; y += 10) {
    for (let x = 0; x < video.width; x += 10) {
      let i = (y * video.width + x) * 4;
      let r = video.pixels[i];
      let g = video.pixels[i + 1];
      let b = video.pixels[i + 2];

      if (r > redThreshold && r > g + sensitivity && r > b + sensitivity) {
        redDetected = true;
        return;
      }
    }
  }
}


function extractEye(positions, p1, p2, p3, p4) {
  if (positions.length > 0) {
    let x1 = positions[p1][0];
    let y1 = positions[p1][1];
    let x2 = positions[p2][0];
    let y2 = positions[p2][1];
    let x3 = positions[p3][0];
    let y3 = positions[p3][1];
    let x4 = positions[p4][0];
    let y4 = positions[p4][1];
    let xMin = min(x1, x2, x3, x4);
    let yMin = min(y1, y2, y3, y4);
    let xMax = max(x1, x2, x3, x4);
    let yMax = max(y1, y2, y3, y4);
    return video.get(xMin, yMin, xMax - xMin, yMax - yMin);
  }
  return null;
}

function drawMaskedEllipse(img, x, y, w, h) {
  
  let mask = createGraphics(w, h);
  mask.pixelDensity(10); 
  mask.noStroke();
  mask.fill(255); 
  mask.ellipse(w / 2, h / 2, w*1.2, h*0.8); 
  
  img.mask(mask);
  image(img, x - w / 2, y - h / 2, w, h); 

}


function readSerial(value) {
  currentMandala = parseInt(value) === 1 ? 1 : 2; 
}
