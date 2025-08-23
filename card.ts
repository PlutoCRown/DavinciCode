export class Card {
  isWhite: boolean;
  value: string;
  private constructor(isWhite: boolean, value: string) {
    this.isWhite = isWhite;
    this.value = value;
  }

  static sort(cards: Card[]) {
    // FIXME: ai部分
    // TODO: -牌插到随机位置，其他牌从小到大,后续可以考虑迷惑算法
    const 万能牌 = cards.filter((card) => card.value === "-");
    const 按顺序的牌 = cards
      .filter((card) => card.value !== "-")
      .sort((a, b) => Number(a.value) - Number(b.value));
    万能牌.forEach((card) => {
      const 随机位置 = Math.floor(Math.random() * (按顺序的牌.length + 1));
      // 把万能卡插到随机位置
      按顺序的牌.splice(随机位置, 0, card);
    });
    return 按顺序的牌.map((card, index) => new 手牌(card, index));
  }

  static 生成卡组() {
    const cards: Card[] = [new Card(true, "-"), new Card(false, "-")];

    new Array(12).fill(0).forEach((_, i) => {
      cards.push(new Card(true, String(i)));
      cards.push(new Card(false, String(i)));
    });
    return cards;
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
    const content = this.isWhite ? "白" : "黑";
    return `${content}${this.value}`;
  }
}

export const cards = Card.生成卡组();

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
  constructor(位置: number) {
    this.位置 = 位置;
    this.概率集合 = new Set<Card>(cards);
  }
  排除可能性(牌: Card) {
    if (this.公开) return 0; // 保留公开时的可能性
    this.概率集合.delete(牌);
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
}
