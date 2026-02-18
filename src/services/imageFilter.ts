/**
 * 图片过滤服务
 * 过滤无关图片，选择最佳缩略图，验证图片 URL
 * 
 * Requirements: 8.1, 8.2, 8.3, 8.4
 */

export type ModuleType = 
  | 'design_patent'
  | 'invention_patent'
  | 'graphic_trademark'
  | 'text_trademark'
  | 'policy'
  | 'copyright';

// 需要排除的图片模式
const EXCLUDED_PATTERNS: RegExp[] = [
  // 网站 logo 和图标
  /logo/i,
  /icon/i,
  /favicon/i,
  /sprite/i,
  /nav-/i,
  /badge/i,
  /button/i,
  // 广告和装饰
  /banner/i,
  /ad-/i,
  /\bad\b/i,
  /promo/i,
  /placeholder/i,
  /blank/i,
  /spacer/i,
  // UI 元素
  /arrow/i,
  /chevron/i,
  /close/i,
  /search/i,
  /menu/i,
  /caret/i,
  /dropdown/i,
  // 特定网站的无关图片
  /justatic\.com/i,
  /images\/G\//i,
  /images\/S\//i,
  /pixel\.gif/i,
  /tracking/i,
  /analytics/i,
  // 社交媒体图标
  /facebook/i,
  /twitter/i,
  /linkedin/i,
  /instagram/i,
  /youtube/i,
  /pinterest/i,
  // 支付图标
  /visa/i,
  /mastercard/i,
  /paypal/i,
  /payment/i,
  // 评分星星
  /star/i,
  /rating/i,
];

// 各模块有效图片模式
const VALID_PATENT_PATTERNS: RegExp[] = [
  /patentimages\.storage\.googleapis\.com/i,
  /patents\.justia\.com\/patent\/\d+\/images/i,
  /worldwide\.espacenet\.com\/patent\/drawing/i,
  /pdfpiw\.uspto\.gov/i,
  /lens\.org\/.*\/patent.*image/i,
  /patentguru\.com\/.*\/image/i,
  /freepatentsonline\.com\/.*\.png/i,
  /freepatentsonline\.com\/.*\.jpg/i,
];

const VALID_TRADEMARK_PATTERNS: RegExp[] = [
  /static\.trademarkia\.com\/images/i,
  /trademarks\.justia\.com\/media/i,
  /euipo\.europa\.eu\/eSearch\/images/i,
  /wipo\.int\/.*\/branddb.*image/i,
  /tsdr\.uspto\.gov.*image/i,
];

const VALID_ECOMMERCE_PATTERNS: RegExp[] = [
  /m\.media-amazon\.com\/images\/I\//i,
  /i\.ebayimg\.com\/images\/g\//i,
  /i5\.walmartimages\.com/i,
  /ae\d+\.alicdn\.com/i,
  /img\.temu\.com/i,
  /etsystatic\.com\/.*\/il_/i,
];

const VALID_STOCK_IMAGE_PATTERNS: RegExp[] = [
  /shutterstock\.com.*image/i,
  /gettyimages\.com.*image/i,
  /istockphoto\.com.*image/i,
  /stock\.adobe\.com.*image/i,
  /image\.shutterstock\.com/i,
  /media\.gettyimages\.com/i,
  /media\.istockphoto\.com/i,
];

// 最小图片尺寸（像素）
const MIN_IMAGE_SIZE = 50;

// 图片尺寸正则
const SIZE_PATTERN = /[_-](\d+)x(\d+)/i;
const SMALL_SIZE_PATTERN = /[_-](thumb|small|tiny|mini|xs|sm)/i;

export class ImageFilterService {
  /**
   * 过滤模块相关图片
   */
  filterImages(
    images: string[],
    moduleType: ModuleType,
    source?: string
  ): string[] {
    if (!images || images.length === 0) return [];

    return images.filter(url => {
      // 基本验证
      if (!this.isValidUrl(url)) return false;
      
      // 排除无关图片
      if (this.isExcludedImage(url)) return false;
      
      // 排除小图片
      if (this.isSmallImage(url)) return false;
      
      // 模块特定验证
      return this.isValidForModule(url, moduleType, source);
    });
  }

  /**
   * 选择最佳缩略图
   */
  selectBestThumbnail(
    images: string[],
    moduleType: ModuleType,
    source?: string
  ): string | null {
    const filtered = this.filterImages(images, moduleType, source);
    if (filtered.length === 0) return null;

    // 优先选择模块特定的图片
    const moduleSpecific = filtered.filter(url => 
      this.isModuleSpecificImage(url, moduleType)
    );

    if (moduleSpecific.length > 0) {
      return this.selectLargestImage(moduleSpecific);
    }

    // 否则选择最大的图片
    return this.selectLargestImage(filtered);
  }

  /**
   * 验证图片 URL 是否有效
   */
  isValidImage(url: string, moduleType: ModuleType): boolean {
    if (!this.isValidUrl(url)) return false;
    if (this.isExcludedImage(url)) return false;
    if (this.isSmallImage(url)) return false;
    return this.isValidForModule(url, moduleType);
  }

  /**
   * 获取图片不可用原因
   */
  getUnavailableReason(url: string | null | undefined): string | undefined {
    if (!url) return 'No image URL provided';
    if (!this.isValidUrl(url)) return 'Invalid image URL format';
    if (this.isExcludedImage(url)) return 'Image appears to be a logo or UI element';
    if (this.isSmallImage(url)) return 'Image is too small';
    return undefined;
  }

  /**
   * 验证 URL 格式
   */
  private isValidUrl(url: string): boolean {
    if (!url || typeof url !== 'string') return false;
    
    try {
      const parsed = new URL(url);
      return ['http:', 'https:'].includes(parsed.protocol);
    } catch {
      return false;
    }
  }

  /**
   * 检查是否为排除的图片
   */
  private isExcludedImage(url: string): boolean {
    return EXCLUDED_PATTERNS.some(pattern => pattern.test(url));
  }

  /**
   * 检查是否为小图片
   */
  private isSmallImage(url: string): boolean {
    // 检查 URL 中的尺寸信息
    const sizeMatch = url.match(SIZE_PATTERN);
    if (sizeMatch) {
      const width = parseInt(sizeMatch[1], 10);
      const height = parseInt(sizeMatch[2], 10);
      if (width < MIN_IMAGE_SIZE || height < MIN_IMAGE_SIZE) {
        return true;
      }
    }

    // 检查小图片标识
    if (SMALL_SIZE_PATTERN.test(url)) {
      return true;
    }

    return false;
  }

  /**
   * 检查图片是否对特定模块有效
   */
  private isValidForModule(
    url: string,
    moduleType: ModuleType,
    source?: string
  ): boolean {
    // 如果是模块特定图片，直接返回 true
    if (this.isModuleSpecificImage(url, moduleType)) {
      return true;
    }

    // 对于版权检测，接受电商和图库图片
    if (moduleType === 'copyright') {
      return this.isEcommerceImage(url) || this.isStockImage(url);
    }

    // 对于专利模块，优先专利图片，但也接受其他图片
    if (moduleType === 'design_patent' || moduleType === 'invention_patent') {
      // 如果来源是专利网站，接受所有非排除图片
      if (source && this.isPatentSource(source)) {
        return true;
      }
      return true; // 接受所有非排除图片
    }

    // 对于商标模块
    if (moduleType === 'graphic_trademark' || moduleType === 'text_trademark') {
      if (source && this.isTrademarkSource(source)) {
        return true;
      }
      return true;
    }

    // 政策模块接受所有非排除图片
    return true;
  }

  /**
   * 检查是否为模块特定图片
   */
  private isModuleSpecificImage(url: string, moduleType: ModuleType): boolean {
    switch (moduleType) {
      case 'design_patent':
      case 'invention_patent':
        return VALID_PATENT_PATTERNS.some(p => p.test(url));
      case 'graphic_trademark':
      case 'text_trademark':
        return VALID_TRADEMARK_PATTERNS.some(p => p.test(url));
      case 'copyright':
        return this.isEcommerceImage(url) || this.isStockImage(url);
      default:
        return false;
    }
  }

  /**
   * 检查是否为电商图片
   */
  private isEcommerceImage(url: string): boolean {
    return VALID_ECOMMERCE_PATTERNS.some(p => p.test(url));
  }

  /**
   * 检查是否为图库图片
   */
  private isStockImage(url: string): boolean {
    return VALID_STOCK_IMAGE_PATTERNS.some(p => p.test(url));
  }

  /**
   * 检查来源是否为专利网站
   */
  private isPatentSource(source: string): boolean {
    const patentSources = [
      'patents.google.com',
      'lens.org',
      'patents.justia.com',
      'patentguru.com',
      'espacenet.com',
      'freepatentsonline.com',
      'uspto.gov',
    ];
    return patentSources.some(s => source.includes(s));
  }

  /**
   * 检查来源是否为商标网站
   */
  private isTrademarkSource(source: string): boolean {
    const trademarkSources = [
      'trademarkia.com',
      'trademarks.justia.com',
      'euipo.europa.eu',
      'wipo.int',
      'uspto.gov',
    ];
    return trademarkSources.some(s => source.includes(s));
  }

  /**
   * 从 URL 中提取图片尺寸
   */
  private extractImageSize(url: string): { width: number; height: number } | null {
    const match = url.match(SIZE_PATTERN);
    if (match) {
      return {
        width: parseInt(match[1], 10),
        height: parseInt(match[2], 10),
      };
    }
    return null;
  }

  /**
   * 选择最大的图片
   */
  private selectLargestImage(images: string[]): string {
    if (images.length === 1) return images[0];

    let largest = images[0];
    let largestArea = 0;

    for (const url of images) {
      const size = this.extractImageSize(url);
      if (size) {
        const area = size.width * size.height;
        if (area > largestArea) {
          largestArea = area;
          largest = url;
        }
      }
    }

    return largest;
  }
}

export const imageFilterService = new ImageFilterService();
