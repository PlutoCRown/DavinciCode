import { Card, 手牌 } from "./card";
import type { Player } from "./player";
import random from "./random";
import { shuffle } from "./utils";

type AcceptPlayer = [Player, Player, Player?, Player?];
export const 分配卡数量 = 24;

export class 达芬奇密码 {
  players: Player[];
  hiddenCards: Card[];
  currentIndex: number = 0;
  nextIndex: number = 1;
  isEnd = false;
  turn = 0;
  rightCount = 0;

  constructor(players: AcceptPlayer) {
    this.players = players as Player[];
  }

  发牌() {
    const randomCard = shuffle([...Card.全部牌组]);
    // 26张牌
    // 2个人：每人 12 张牌，盖 2 个
    // 3个人：每人 8 张牌，盖 2 个
    // 4个人：每人 6 张牌，盖 2 个
    this.hiddenCards = randomCard.splice(0, 2);
    const perNumber = 分配卡数量 / this.players.length;
    this.players.forEach((player) => {
      player!.发牌(randomCard.splice(0, perNumber));
    });
    this.players.forEach((player) => {
      player.开局(this.players);
    });
  }
  /**
   * 游戏下一步行动的方法
   * 处理玩家的指控和手牌揭露逻辑，并判断游戏是否结束
   */
  下一步() {
    // 如果游戏已结束，则直接返回
    if (this.isEnd) return;
    this.turn++;
    console.log(
      "🔄 现在是第",
      this.turn,
      "回合",
      `${this.当前行动玩家.name} -> ${this.当前被指控玩家.name}`
    );
    // 当前行动玩家对当前被指控玩家进行指控
    const 指控牌 = this.当前行动玩家.决策指控(this.当前被指控玩家);
    // 检查指控是否正确
    const 指控正确 = this.当前被指控玩家.承认(指控牌);
    if (指控正确) {
      this.rightCount++;
      // 如果指控正确，被指控玩家揭露对应位置的牌
      // 公开被揭露的牌
      const 牌 = this.当前被指控玩家.揭露手牌(指控牌.位置);
      this.公布公开牌消息(this.当前被指控玩家, 牌);
    } else {
      // 如果指控错误，当前行动玩家需要揭露自己的一张牌
      const 目标位置 = this.当前行动玩家.决策揭露手牌();
      const 牌 = this.当前行动玩家.揭露手牌(目标位置);
      // 公开被揭露的牌
      this.公布公开牌消息(this.当前行动玩家, 牌);
      this.公布否认消息(this.当前被指控玩家, 指控牌);
    }

    // 检查是否只剩一个或更少的存活玩家
    if (this.players.filter((player) => player.存活).length <= 1) {
      // 游戏结束
      console.log(
        `游戏结束! 获胜者是${
          this.players.find((i) => i.存活).name
        }。所有玩家的正确率是 ${this.rightCount} / ${this.turn} `
      );
      console.log("复盘数据序列", random.历史随机值);

      this.isEnd = true;
    } else {
      // 设置下一步行动玩家
      // 跳过已淘汰的玩家，找到下一个存活的玩家
      this.nextIndex = (this.currentIndex + 1) % this.players.length;
      while (!this.当前被指控玩家.存活) {
        this.nextIndex = (this.nextIndex + 1) % this.players.length;
      }
      // 更新当前行动玩家索引
      this.currentIndex = this.nextIndex;
      // 计算下一个行动玩家索引
      this.nextIndex = (this.currentIndex + 1) % this.players.length;
      // 确保下一个行动玩家是存活的
      while (!this.players[this.nextIndex].存活) {
        this.nextIndex = (this.nextIndex + 1) % this.players.length;
      }
    }
  }
  公布公开牌消息(玩家: Player, 公开牌: 手牌) {
    this.players.forEach((player) => {
      if (player !== 玩家) {
        player.得知公开牌消息(玩家, 公开牌);
      }
    });
  }
  公布否认消息(玩家: Player, 否认牌: 手牌) {
    this.players.forEach((player) => {
      if (player !== 玩家) {
        player.得知否认牌消息(玩家, 否认牌);
      }
    });
  }
  get 当前行动玩家() {
    return this.players[this.currentIndex];
  }
  get 当前被指控玩家() {
    return this.players[this.nextIndex];
  }
  toString() {
    const div = "\n* ";
    return (
      `===当前局面===${div}` +
      "未分配牌：" +
      this.hiddenCards.map((card) => card.toString()).join(" ") +
      div +
      this.players
        .map((p, i) => (this.currentIndex == i ? "> " : "  ") + p.toString())
        .join(div) +
      `\n==============\n\n`
    );
  }
}
