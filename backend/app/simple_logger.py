import json
import os
from datetime import datetime
from typing import Dict, Any, Optional

class SimpleLogger:
    """简化的日志记录器，直接写入本地文件"""
    
    def __init__(self, log_dir: str = "logs"):
        self.log_dir = log_dir
        self.query_log_file = os.path.join(log_dir, "query_logs.txt")
        self.feedback_log_file = os.path.join(log_dir, "feedback_logs.txt")
        self.ensure_log_directory()
    
    def ensure_log_directory(self):
        """确保日志目录存在"""
        if not os.path.exists(self.log_dir):
            os.makedirs(self.log_dir)
    
    def log_query(self, query: str, response_time: float, result_count: int, 
                  success: bool = True, error_message: Optional[str] = None,
                  file_path: Optional[str] = None, token_usage: Optional[int] = None):
        """记录查询日志"""
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        
        log_entry = {
            "timestamp": timestamp,
            "query": query,
            "file_path": file_path or "无",
            "response_time_ms": round(response_time * 1000, 2),
            "result_count": result_count,
            "token_usage": token_usage or "N/A",
            "success": success,
            "error_message": error_message or "无"
        }
        
        # 格式化为易读的文本格式
        log_text = f"""
[{timestamp}] 查询日志
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
查询内容: {query}
数据文件: {log_entry['file_path']}
响应时间: {log_entry['response_time_ms']}ms
结果数量: {result_count}
Token消耗: {log_entry['token_usage']}
执行状态: {'✅ 成功' if success else '❌ 失败'}
错误信息: {log_entry['error_message']}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
"""
        
        try:
            with open(self.query_log_file, 'a', encoding='utf-8') as f:
                f.write(log_text)
            print(f"查询日志已记录: {query[:50]}...")
        except Exception as e:
            print(f"记录查询日志失败: {e}")
    
    def log_feedback(self, query: str, feedback_type: str, response_time: float, 
                    result: Optional[Any] = None, token_usage: Optional[int] = None):
        """记录用户反馈日志"""
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        
        feedback_text = "👍 有用" if feedback_type == "like" else "👎 没用"
        
        log_entry = {
            "timestamp": timestamp,
            "feedback_type": feedback_type,
            "feedback_text": feedback_text,
            "query": query,
            "response_time_ms": round(response_time * 1000, 2),
            "token_usage": token_usage or "N/A",
            "result_preview": str(result)[:200] + "..." if result else "无结果"
        }
        
        # 格式化为易读的文本格式
        log_text = f"""
[{timestamp}] 用户反馈
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
反馈类型: {feedback_text}
查询内容: {query}
响应时间: {log_entry['response_time_ms']}ms
Token消耗: {log_entry['token_usage']}
结果预览: {log_entry['result_preview']}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
"""
        
        try:
            with open(self.feedback_log_file, 'a', encoding='utf-8') as f:
                f.write(log_text)
            print(f"用户反馈已记录: {feedback_text} - {query[:50]}...")
        except Exception as e:
            print(f"记录用户反馈失败: {e}")
    
    def get_log_summary(self) -> Dict[str, Any]:
        """获取日志摘要信息"""
        try:
            query_count = 0
            feedback_count = 0
            like_count = 0
            dislike_count = 0
            total_response_time = 0
            success_count = 0
            
            # 分析查询日志
            if os.path.exists(self.query_log_file):
                with open(self.query_log_file, 'r', encoding='utf-8') as f:
                    content = f.read()
                    query_count = content.count("查询日志")
                    success_count = content.count("✅ 成功")
                    
                    # 提取响应时间计算平均值
                    import re
                    time_matches = re.findall(r'响应时间: (\d+\.?\d*)ms', content)
                    if time_matches:
                        total_response_time = sum(float(match) for match in time_matches)
            
            # 分析反馈日志
            if os.path.exists(self.feedback_log_file):
                with open(self.feedback_log_file, 'r', encoding='utf-8') as f:
                    content = f.read()
                    feedback_count = content.count("用户反馈")
                    like_count = content.count("👍 有用")
                    dislike_count = content.count("👎 没用")
            
            avg_response_time = total_response_time / query_count if query_count > 0 else 0
            success_rate = (success_count / query_count * 100) if query_count > 0 else 0
            like_rate = (like_count / feedback_count * 100) if feedback_count > 0 else 0
            
            return {
                "query_count": query_count,
                "feedback_count": feedback_count,
                "like_count": like_count,
                "dislike_count": dislike_count,
                "avg_response_time_ms": round(avg_response_time, 2),
                "success_rate_percent": round(success_rate, 2),
                "like_rate_percent": round(like_rate, 2),
                "query_log_file": self.query_log_file,
                "feedback_log_file": self.feedback_log_file
            }
        except Exception as e:
            print(f"获取日志摘要失败: {e}")
            return {
                "query_count": 0,
                "feedback_count": 0,
                "like_count": 0,
                "dislike_count": 0,
                "avg_response_time_ms": 0,
                "success_rate_percent": 0,
                "like_rate_percent": 0,
                "query_log_file": self.query_log_file,
                "feedback_log_file": self.feedback_log_file
            }

# 全局日志实例
logger = SimpleLogger()