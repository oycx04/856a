/**
 * 数据源爬取测试脚本
 * 测试 Firecrawl 能否正确爬取各数据源的搜索结果
 * 
 * 测试关键词: 耳机 (headphones)
 * 
 * 测试内容：
 * 1. 外观专利数据源 (Design Patent)
 * 2. 发明专利数据源 (Invention Patent)
 * 3. 图形商标数据源 (Graphic Trademark)
 * 4. 文字商标数据源 (Text Trademark)
 */

import { firecrawlAdapter } from './adapters/firecrawlAdapter';
import { 
  DESIGN_PATENT_DATA_SOURCES, 
  INVENTION_PATENT_DATA_SOURCES,
  TRADEMARK_DATA_SOURCES 
} from './config/dataSources';

// 测试关键词
const TEST_KEYWORD = 'headphones';
const TEST_KEYWORD_CN = '耳机';

// 测试结果接口
interface DataSourceTestResult {
  name: string;
  searchUrl: string;
  success: boolean;
