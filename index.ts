import { 达芬奇密码 } from "./game";
import { Player } from "./player";

const 游戏 = new 达芬奇密码([
  new Player("我自己"),
  new Player("魔理沙"),
  new Player("八云紫"),
  new Player("琪露诺"),
]);

游戏.发牌();
console.log(游戏.toString());

const run = async () => {
  游戏.下一步();
  console.log(游戏.toString());
  if (!游戏.isEnd) {
    // await new Promise((resolve) => setTimeout(resolve, 100));
    setTimeout(run);
  }
};
run();
