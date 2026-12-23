uniform float uSeaY, uSea;
varying vec3 vW;
void main() {
  vW = position + vec3(0., uSeaY - (1. - uSea) * 2., 0.);
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
}
