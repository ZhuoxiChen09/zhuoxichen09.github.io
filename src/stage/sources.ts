export const portrait = '/media/portrait-still.webp';

export interface PrintSource {
  load(): Promise<HTMLImageElement | HTMLVideoElement | HTMLCanvasElement>;
}

export const still: PrintSource = {
  async load() {
    const image = new Image();
    image.src = portrait;
    await image.decode();
    return image;
  },
};
