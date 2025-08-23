import Random from "./random";
/**
 * 洗牌算法
 */
export function shuffle<T>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Random.nextInt(0, i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
