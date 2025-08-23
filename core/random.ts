class Random {
  历史随机值: number[] = []; // 这个值跑到最后会把某张牌概率搞到0
  private 当前索引: number = 0;
  private mockMode: boolean = false;

  nextInt(min: number, max: number): number {
    if (min >= max) throw new Error("min必须小于max");
    // if (min > max) throw new Error("min必须小于max");
    // if (min == max) return min;
    let 随机值: number;
    if (this.mockMode) {
      // mock模式：按顺序重放历史值
      if (this.当前索引 >= this.历史随机值.length) {
        throw new Error("历史随机值已用完，无法继续mock模式");
      }
      随机值 = this.历史随机值[this.当前索引];
      this.当前索引++;
    } else {
      // 正常模式：生成新的随机值并存储
      随机值 = Math.random();
      this.历史随机值.push(随机值);
    }

    // 将0-1的随机值映射到min-max范围
    const 范围 = max - min;
    const 映射值 = Math.floor(随机值 * 范围) + min;

    return 映射值;
  }
}
export default new Random();
