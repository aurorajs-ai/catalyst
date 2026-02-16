import * as dayjs from 'dayjs';

export class Utils {
  static nowDate(): string {
    return dayjs().format('YYYY-MM-DD');
  }

  static nowTimestamp(): string {
    return dayjs().format('YYYY-MM-DD HH:mm:ss');
  }
}
