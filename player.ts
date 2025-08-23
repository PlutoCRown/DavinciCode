import { Card, cards, 手牌, 概率手牌 } from "./card";
import { 分配卡数量 } from "./game";
import Random from "./random";

let globalIndex = 0;
export class Player {
  id: number;
  name: string;
  private 我的手牌: 手牌[];
  其他对家: Map<number, Partner>;

  constructor(name: string) {
    this.id = globalIndex++;
    this.name = name;
    this.其他对家 = new Map();
  }

  get 存活() {
    return this.我的手牌.some((c) => !c.公开);
  }

  看牌背() {
    return this.我的手牌.map((c) => ({
      isWhite: c.内容.isWhite,
      index: c.位置,
    }));
  }
  发牌(牌: Card[]) {
    this.我的手牌 = Card.sort(牌);
  }

  开局(players: Player[]) {
    players.map((player) => {
      if (player.id == this.id) return;
      const 对家 = new Partner(player, 分配卡数量 / players.length, this.name);
      this.其他对家.set(player.id, 对家);
      对家.排除策略_看牌背颜色(player.看牌背());
      对家.排除策略_自己持有牌(this.我的手牌);
      对家.排除策略_位置本身();
    });
  }

  决策指控(下家: Player) {
    const 猜测对象 = this.其他对家.get(下家.id)!;
    // TODO: 现在先对下家刷数据即可，后续可以应该每回合对每家刷，因为把某个数据刷少了也能同步猜出其他家的牌
    猜测对象.排除策略_框定大小范围();
    const 牌 = 猜测对象.最可能;
    console.log(`${this.name} 正在行动，他认为 ${下家.name} 的牌可能如下: `);
    猜测对象.在我想象中的牌.forEach((c) => {
      const a = [...c.概率集合];
      console.log(
        `第${c.位置}张 ${c.isWhite ? "白" : "黑"}牌 可能是: ${
          c.公开 ? "已经公开了" : a.map((i) => i.toString().slice(1)).join(", ")
        }`
      );
    });
    // FIXME: ai部分
    // 这里还要进行决策选哪张，不能随机选
    const result = new 手牌(
      [...牌.概率集合][Random.nextInt(0, 牌.概率集合.size)],
      牌.位置
    );
    if (牌.概率集合.size <= 1) {
      console.log(`✨ ${this.name} 信心十足！`);
    } else {
      console.log(`${this.name} 有 1/${牌.概率集合.size} 的把握`);
    }
    console.log(
      `于是 ${this.name} 指控 ${下家.name} 的第 ${result.位置} 张牌是 ${result.内容}。`
    );
    return result;
  }
  承认(牌: 手牌) {
    const right = this.我的手牌[牌.位置].内容 === 牌.内容;
    console.log(right ? "✅ 猜对了！" : "❌ 然而这并不对...");
    return right;
  }
  揭露手牌(位置: number) {
    console.log(
      `${this.name} 翻开了第 ${位置} 张手牌，牌面是 ${this.我的手牌[位置].内容}。\n`
    );
    this.我的手牌[位置].公开 = true;
    return this.我的手牌[位置];
  }
  决策揭露手牌() {
    // FIXME: ai部分
    // 你应该公开一张自己的牌，但是尽可能的不要缩小你的范围 导致别人更容易猜中
    // 以公开消息推断其他人对自己是否有已知牌，优先公开容易被猜到的牌
    return this.我的手牌.findIndex((c) => !c.公开)!;
  }
  得知公开牌消息(玩家: Player, 公开牌: 手牌) {
    const 公开人 = this.其他对家.get(玩家.id)!;
    公开人.在我想象中的牌
      .find((概率手牌) => 概率手牌.位置 === 公开牌.位置)
      .被公开(公开牌.内容);
    公开人.排除策略_顺序性(公开牌);
    // 所有人都不可能持有这张牌了
    this.其他对家.forEach((每个人) => {
      每个人.排除策略_此牌已被其他人公开(公开牌);
    });
  }
  得知否认牌消息(玩家: Player, 否认牌: 手牌) {
    this.其他对家.get(玩家.id)!.排除策略_否认了此牌(否认牌);
  }
  toString() {
    return (
      this.name +
      (this.存活 ? "(存活)" : "(死亡)") +
      "\t" +
      this.我的手牌.map((c) => c.toString().padEnd(5, " ")).join(" ")
    );
  }
}

// 对家，猜测玩家
class Partner {
  本体: Player;
  主视角: string;

  在我想象中的牌: 概率手牌[] = [];
  constructor(player: Player, 手牌数量: number, me) {
    this.本体 = player;
    this.主视角 = me;
    this.在我想象中的牌 = new Array(手牌数量)
      .fill(0)
      .map((_, index) => new 概率手牌(index, { name: this.本体.name, me }));
  }
  // region: 初始化策略
  排除策略_看牌背颜色(牌背: { isWhite: boolean; index: number }[]) {
    this.在我想象中的牌.forEach((每张牌) => {
      const 看到的牌背 = 牌背.find((背) => 背.index === 每张牌.位置);
      if (!看到的牌背) return;
      每张牌.isWhite = 看到的牌背.isWhite;
      // 过滤这种颜色的牌
      cards
        .filter((c) => c.isWhite != 看到的牌背.isWhite)
        .forEach((c) => 每张牌.排除可能性(c, "看牌背颜色就知道了"));
    });
  }
  排除策略_位置本身() {
    // 在同色的牌里面
    // 0: 任何可能 不可能是8,9,10,11
    // 1: 任何可能 不可能是9,10,11
    // 2: 不可能是0 不可能是10,11
    // 3: 不可能是0,1 不可能是11
    // 4: 不可能是0,1,2 任何可能
    // 5: 不可能是0,1,2,3 任何可能

    const 白色牌 = this.在我想象中的牌.filter((card) => card.isWhite);
    const 存在的白色牌 = cards
      .filter((i) => i.isWhite && i.value !== "-")
      .toSorted((a, b) => Number(a) - Number(b));
    const 黑色牌 = this.在我想象中的牌.filter((card) => !card.isWhite);
    const 存在的黑色牌 = cards
      .filter((i) => !i.isWhite && i.value !== "-")
      .toSorted((a, b) => Number(a) - Number(b));
    // 正向排除
    for (let i = 2; i < 白色牌.length; i++) {
      存在的白色牌
        .slice(0, i - 1)
        .forEach((这个可能) =>
          白色牌[i].排除可能性(这个可能, "排除策略_位置本身")
        );
    }
    for (let i = 2; i < 黑色牌.length; i++) {
      存在的黑色牌
        .slice(0, i - 1)
        .forEach((这个可能) =>
          黑色牌[i].排除可能性(这个可能, "排除策略_位置本身")
        );
    }
    // 负向排除
    let iter = 0;
    for (let i = 白色牌.length - 3; i >= 0; i--) {
      iter++;
      存在的白色牌
        .slice(存在的白色牌.length - iter, 存在的白色牌.length)
        .forEach((这个可能) =>
          白色牌[i].排除可能性(这个可能, "排除策略_位置本身")
        );
    }
    iter = 0;
    for (let i = 黑色牌.length - 3; i >= 0; i--) {
      iter++;
      存在的黑色牌
        .slice(存在的黑色牌.length - iter, 存在的黑色牌.length)
        .forEach((这个可能) =>
          黑色牌[i].排除可能性(这个可能, "排除策略_位置本身")
        );
    }
  }
  排除策略_自己持有牌(我的牌: 手牌[]) {
    我的牌.forEach((牌) => {
      this.在我想象中的牌.forEach((每张牌) => {
        每张牌.排除可能性(牌.内容, "这张牌在我手里");
      });
    });
  }
  // region: 监听变化策略
  排除策略_此牌已被其他人公开(公开牌: 手牌) {
    this.在我想象中的牌.forEach((每张牌) => {
      每张牌.排除可能性(公开牌.内容, "有人公开了" + 公开牌.内容.toString());
    });
  }
  排除策略_顺序性(已知移除牌: 手牌) {
    // 例如手牌存在以下可能性，那么将会移除
    // 1 2 3 4 * * * * * ...
    // 1 2 3 4 * * * * * ...
    //        (5)        ...
    // * * * * * 6 7 8 9 ...
    // * * * * * 6 7 8 9 ...
    // * * * * * 6 7 8 9 ...
    if (已知移除牌.内容.value == "-") return;
    this.在我想象中的牌.forEach((每张牌, 位置) => {
      if (每张牌.公开) return; // 公开的牌就没必要再算了
      const toRemove: Card[] = [];
      if (每张牌.位置 < 已知移除牌.位置) {
        // 对于每张左边的牌
        每张牌.概率集合.forEach((牌) => {
          // 比公开牌还大  的猜测移除
          Card.左比右大(牌, 已知移除牌.内容) && toRemove.push(牌);
        });
      } else if (每张牌.位置 > 已知移除牌.位置) {
        // 对于每张右边的牌
        每张牌.概率集合.forEach((牌) => {
          // 比公开牌还小 的猜测移除
          Card.左比右小(牌, 已知移除牌.内容) && toRemove.push(牌);
        });
      }
      toRemove.forEach((牌) =>
        每张牌.排除可能性(
          牌,
          "a顺序性" +
            `, 他第${已知移除牌.位置}张牌都是${已知移除牌.内容}，那第${位置}张牌不可能是${牌}`
        )
      );
    });
  }

  排除策略_否认了此牌(否认牌: 手牌) {
    this.在我想象中的牌
      .find((概率手牌) => 概率手牌.位置 === 否认牌.位置)
      .排除可能性(否认牌.内容, "他刚才否则这个指控");
  }
  // region: 执行前约束策略
  排除策略_框定大小范围() {
    /**
    | 例如 刚排除了最后一张牌是11，那么他前面的所有牌都失去了11的可能性
    | 第 n 张牌排除可能性后，如范围发生缩小（例如原本可能性是347， 排除了3或者7），那么需要广播该位置
    | 例如手牌存在以下可能性
    | 1 2 3 4 5 6       ...
    | 1 2 3 4 5 6       ...
    |     * 4     7     ...
    |       * 5 6 7 8 9 ...
    |       * 5 6 7 8 9 ...
    |       * 5 6 7 8 9 ...
    |       * 5 6 7 8 9 ...
    | 移除第n牌3可能性的时候，也要移除n+牌的4可能性
    | 1 2 3 * * *       ...  
    | 1 2 3 * * *       ...
    |     3 4     *     ...
    |       4 5 6 7 8 9 ...
    |       4 5 6 7 8 9 ...
    |       4 5 6 7 8 9 ...
    |       4 5 6 7 8 9 ...
    | 移除第n牌7可能性的时候，也要移除n-牌的4 5 6可能性
    */
    this.在我想象中的牌.forEach((这张牌, 位置) => {
      const 最小的可能 = 这张牌.getSidePropCard(false);
      const 最大的可能 = 这张牌.getSidePropCard(true);
      this.在我想象中的牌.forEach((其他牌, 其他牌位置) => {
        if (其他牌位置 < 位置 && 最大的可能) {
          const a = cards.filter((i) => Card.左比右大(i, 最大的可能));
          a.forEach((i) =>
            其他牌.排除可能性(
              i,
              "后面的牌最大的情况下都比这个值小，" +
                `第${位置}个最大${最大的可能}了，这张肯定不可能是${a}`
            )
          );
        } else if (其他牌位置 > 位置 && 最小的可能) {
          const a = cards.filter((i) => Card.左比右小(i, 最小的可能));
          a.forEach((i) =>
            其他牌.排除可能性(
              i,
              "前面的牌最小的情况都比这个值大 " +
                `第${位置}个最小都是${最小的可能}了，这张肯定不可能是${a}`
            )
          );
        }
      });
    });
  }
  // region: 未实现啊啊啊啊啊啊
  排除策略_未公开但已猜到() {
    // 假如当前对家的当前牌有可能是 黑3、黑8，但是另一家也有这个可能，
    // 但是另一家的有个未公开的黑牌在公开的4前面，实际上对另一家已猜到一定是3了，这时候可以对当前玩家排除3的可能
  }
  排除策略_不可信的_当前玩家发生指控() {
    // 假如当前玩家指控了某家，那他自己肯定没有这张牌（除非他忽悠你）
  }
  get 最可能() {
    const sorted = this.在我想象中的牌
      .filter((概率手牌) => !概率手牌.公开)
      .sort((a, b) => a.可能性 - b.可能性);
    return sorted[0];
  }
}
