import Random from "./random";

export class Card {
  isWhite: boolean;
  value: string;
  private constructor(isWhite: boolean, value: string) {
    this.isWhite = isWhite;
    this.value = value;
  }
  static 白色万能牌 = new Card(true, "-");
  static 黑色万能牌 = new Card(true, "-");
  static 白色数字牌组 = new Array(12)
    .fill(0)
    .map((_, i) => new Card(true, String(i)));
  static 黑色数字牌组 = new Array(12)
    .fill(0)
    .map((_, i) => new Card(false, String(i)));
  static 全部牌组 = [
    Card.白色万能牌,
    Card.黑色万能牌,
    ...Card.白色数字牌组,
    ...Card.黑色数字牌组,
  ];
  static is白牌(card: Card) {
    return card.isWhite;
  }
  static is黑牌(card: Card) {
    return !card.isWhite;
  }

  static sort(cards: Card[]) {
    // FIXME: ai部分
    // TODO: -牌插到随机位置，其他牌从小到大,后续可以考虑迷惑算法
    const 万能牌 = cards.filter((card) => card.value === "-");
    const 按顺序的牌 = cards
      .filter((card) => card.value !== "-")
      .sort((a, b) => {
        // 按数字大小拍，数字一样的白色在黑色前面
        const diff = Number(a.value) - Number(b.value);
        if (diff !== 0) return diff;
        return a.isWhite ? -1 : 1;
      });
    万能牌.forEach((card) => {
      const 随机位置 = Random.nextInt(0, 按顺序的牌.length);
      // 把万能卡插到随机位置
      按顺序的牌.splice(随机位置, 0, card);
    });
    return 按顺序的牌.map((card, index) => new 手牌(card, index));
  }

  static 左比右小(左: Card, 右: Card) {
    if (左.value === "-" && 右.value !== "-") return false; // 有-无法判断
    if (Number(左.value) < Number(右.value)) return true; // 小的比大的小
    if (Number(左.value) == Number(右.value)) return 左.isWhite && !右.isWhite; // 同值的白比黑小
  }
  static 左比右大(左: Card, 右: Card) {
    if (左.value === "-" && 右.value !== "-") return false; // 有-无法判断
    if (Number(左.value) > Number(右.value)) return true; // 小的比大的小
    if (Number(左.value) == Number(右.value)) return !左.isWhite && 右.isWhite;
  }
  toString() {
    // 这俩玩意在终端里看不清。。。
    // const content = this.isWhite ? "⬜" : "⬛";
    const content = this.isWhite ? "白" : "黑";
    return `${content}${this.value}`;
  }
}

export class 手牌 {
  位置 = -1;
  公开 = false;
  内容: Card;
  constructor(card: Card, 位置: number) {
    this.内容 = card;
    this.位置 = 位置;
  }
  toString() {
    const content = this.内容.toString();
    return this.公开 ? `<${content}>` : ` ${content} `;
  }
}

export class 概率手牌 {
  位置: number;
  公开 = false;
  概率集合: Set<Card>;
  已知内容: Card | null;
  isWhite: boolean;
  debug: any;
  constructor(位置: number, dd) {
    this.debug = dd;
    this.位置 = 位置;
    this.概率集合 = new Set<Card>(Card.全部牌组);
  }

  排除可能性(牌: Card, reason: string) {
    if (this.公开) return 0; // 保留公开时的可能性
    // debug
    if (false) {
      if (this.概率集合.has(牌))
        console.info(
          `${this.debug.me} 排除了 ${this.debug.name} 第${
            this.位置
          }张牌是${牌.toString()} 的可能性，因为 ${reason}`
        );
    }
    this.概率集合.delete(牌);
    if (this.概率集合.size == 0) {
      console.error("这张牌的概率变成0了！");
    }
    return this.概率集合.size;
  }
  被公开(牌: Card) {
    this.公开 = true;
    this.已知内容 = 牌;
    return 0;
  }
  get 可能性() {
    if (this.公开) return 1;
    return this.概率集合.size;
  }
  // 获取当前概率集的边界信息
  getSidePropCard(max: boolean): Card | null {
    if (this.公开) return null; // 没啥好清理的了，
    const 同色万能牌 = this.isWhite ? Card.白色万能牌 : Card.黑色万能牌;
    if (this.概率集合.has(同色万能牌)) return null;
    return Array.from(this.概率集合)
      .filter((a) => a.value !== "-")
      .sort((a, b) => (Number(a.value) - Number(b.value)) * (max ? -1 : 1))[0];
  }
}
