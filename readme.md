# Three.js Journey

## Setup
Download [Node.js](https://nodejs.org/en/download/).
Run this followed commands:

``` bash
# Install dependencies (only the first time)
npm install

# Run the local server at localhost:8080
npm run dev

# Build for production in the dist/ directory
npm run build
```

## Interaction
- A loading overlay appears first; once all scene assets finish loading, the **Start** button enables and begins the experience.
- Scroll with your mouse wheel to spawn three trees.
- The trees pop onto random globe vertices and align to those vertex normals.
- Directional lighting now casts and receives shadows on standard-material meshes.
- On scroll, the car mesh named `body002` fades in with a transparent yellow emissive material, then starts fading out 0.03 seconds after scrolling stops.
