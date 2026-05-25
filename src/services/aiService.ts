import { SubStep } from '../types';

/**
 * AI Service for Task Decomposition
 * Supports rule-based instantaneous decomposition for common professional and personal actions,
 * and provides template structures for seamless full Gemini API integration.
 */

// Heuristic database of smart action steps based on task keywords
const HEURISTIC_PATTERNS: Array<{
  keywords: string[];
  steps: string[];
}> = [
  {
    keywords: ['写', '论文', '报告', '文档', '文章', '周报', '方案', '稿', '撰写'],
    steps: [
      '收集背景资料并整理量化指标及参考文献',
      '拟定核心骨架提纲，划分1-3级小标题结构',
      '集中撰写引言与正文核心观点（先追求数量再精减）',
      '核对核心论据、拼写和排版格式，润色后导出 PDF/Word'
    ]
  },
  {
    keywords: ['准备', '演讲', '分享', 'PPT', '幻灯片', '汇报', '沙龙'],
    steps: [
      '明确听众画像，梳理出三个本场最能打动人的痛点场景',
      '规划每一页幻灯片的主题，制作提炼骨干内容的 PPT 草稿',
      '设计引人入胜的破冰开场白和记忆深刻的结尾呼应',
      '模拟讲演 2 遍并进行严格计时，根据节奏调整语速'
    ]
  },
  {
    keywords: ['开发', '代码', '设计', '重构', '系统', '方案', '接口', '技术', '数据库'],
    steps: [
      '梳理系统边界、核心业务调用链路与顺序流程图',
      '设计高拟真度数据库 Schema、索引分布及缓存冷启动策略',
      '定义核心类方法、外部依赖中间件与 API 签名规范',
      '编写基本骨架代码与 mock 测试用例，组织敏捷设计评审'
    ]
  },
  {
    keywords: ['团建', '活动', '开会', '聚餐', '冷餐', '会议', '沙龙', '预定', '门票'],
    steps: [
      '确定预算、预期参与总人数以及偏好的地理商圈范围',
      '筛选对比至少 3 家高评分供应商或场地（评估档期与配套）',
      '确认关键参与核心人员的时间槽，锁定最合适的黄道吉日',
      '确认菜单/设备细节，垫付全款/预付款定金并发送正式邮件通知'
    ]
  },
  {
    keywords: ['学', '看书', '阅读', '网课', '知识', '复习', '考试', '英语', '背单词'],
    steps: [
      '梳理该体系的底层逻辑地图或考点大纲（抓大放小）',
      '拆分每天的阅读/学习番茄钟，制定为期1-2周的微计划',
      '阅读核心章节并用手绘脑图或双链笔记提炼卡片',
      '完成课后自测练习，整理出专属的遗忘易错错题集'
    ]
  },
  {
    keywords: ['清理', '整理', '打扫', '断舍离', '家务', '房间', '搬家', '收纳'],
    steps: [
      '采取归口放置：拆出留存、捐赠或废弃的三类断舍离箱子',
      '按照使用频度空间分配，对高频交互物品做视线内收纳',
      '对容易落灰的墙角、窗台和死角进行精细化除尘拖地',
      '通风换气，摆上干花或香薰喷雾营造干净舒适的氛围仪式感'
    ]
  },
  {
    keywords: ['买', '购物', '挑选', '测评', '装备', '配置', '对比'],
    steps: [
      '理清刚性核心硬需求，舍弃非必要的花哨伪指标',
      '参考社交媒体与专业测评的红红黑黑对比，筛选2个核心备选',
      '进入多个比价电商平台，领券、关注保价政策及售后政策',
      '下单购买并预先腾出防伪、签收拆箱拍视频及说明书查验流程'
    ]
  }
];

const DEFAULT_STEPS = [
  '明确该任务成功的交付标准与时间 deadline 约束',
  '拆解出启动该任务所需的最小物理动作，克服开始拖延',
  '执行过程中闭环核心产出并做好阶段成果保存',
  '交付物进行自我核算或寻求同事反馈，最后完成归档'
];

export class AiService {
  /**
   * Generates step breakdown based on task title.
   * If API key is provided, this could be upgraded to make a live Google GenAI call,
   * otherwise it falls back to the instantaneous premium Heuristic engine.
   */
  public static async decomposeTask(
    taskTitle: string,
    apiKey?: string
  ): Promise<SubStep[]> {
    // Standardized delay for realistic AI reflection feel
    await new Promise(resolve => setTimeout(resolve, 800));

    if (apiKey) {
      try {
        return await this.decomposeTaskWithRealGemini(taskTitle, apiKey);
      } catch (err) {
        console.warn('Real Gemini API call failed, backing up to high-fidelity Heuristic engine.', err);
      }
    }

    // Heuristic breakdown calculation
    const titleLower = taskTitle.toLowerCase();
    const matched = HEURISTIC_PATTERNS.find(pattern =>
      pattern.keywords.some(kw => titleLower.includes(kw))
    );

    const stepTitles = matched ? matched.steps : DEFAULT_STEPS;
    
    return stepTitles.map((step, idx) => ({
      id: `ai-step-${Date.now()}-${idx}`,
      title: step,
      completed: false
    }));
  }

  /**
   * Real server proxy / browser execution method for Google Gemini using standard @google/genai format.
   * (Written cleanly for future configuration)
   */
  private static async decomposeTaskWithRealGemini(
    taskTitle: string,
    apiKey: string
  ): Promise<SubStep[]> {
    // Because @google/genai requires server execution normally (to safeguard key),
    // we show the programmatic model call.
    // Recommended schema structure (Type.ARRAY of Type.STRING)
    const prompt = `请帮我把这个复杂任务：【${taskTitle}】 拆解成 3 到 5 个明确、具体的、可立即落地执行的「下一步微动作子步骤」。
要求：
- 步骤具有逻辑推进顺序。
- 语言简练，每个步骤一句话。
- 返回 JSON 格式数组，每一项是步骤文本。不要包含 Markdown 外壳。`;

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + apiKey, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'ARRAY',
            items: {
              type: 'STRING'
            }
          }
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API returned status: ${response.status}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty response from Gemini');

    const list: string[] = JSON.parse(text);
    return list.map((step, idx) => ({
      id: `real-ai-step-${Date.now()}-${idx}`,
      title: step,
      completed: false
    }));
  }
}
