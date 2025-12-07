export class Utils{
    public static formatShort(num: number): string {
        return num >= 1_000_000_000_000 ? (num / 1_000_000_000_000).toFixed(1).replace(/\.0$/, '') + 't' :
            num >= 1_000_000_000 ? (num / 1_000_000_000).toFixed(1).replace(/\.0$/, '') + 'b' :
            num >= 1_000_000 ? (num / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'm' :
            num >= 1_000 ? (num / 1_000).toFixed(1).replace(/\.0$/, '') + 'k' :
            num.toString();
    }
}