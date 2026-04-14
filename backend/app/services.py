import pandas as pd
import json
from typing import List, Dict, Any, Tuple, Optional
import io
import os
import pandasai as pai
from pandasai_openai import OpenAI
from openai import AuthenticationError

DEFAULT_API_BASE = "https://api.siliconflow.cn/v1"
DEFAULT_MODEL = "Pro/deepseek-ai/DeepSeek-V3"
DEFAULT_API_KEY = os.getenv("PANDASAI_API_KEY", "")

def configure_llm(api_key: Optional[str] = None, api_base: Optional[str] = None, model: Optional[str] = None):
    if not api_key:
        api_key = DEFAULT_API_KEY
    if not api_base:
        api_base = DEFAULT_API_BASE
    if not model:
        model = DEFAULT_MODEL
    
    if not api_key:
        return None
    
    llm = OpenAI(api_token=api_key, api_base=api_base)
    llm.model = model
    pai.config.set({"llm": llm})
    return llm

default_llm = configure_llm()

def process_excel(file_path: str) -> Tuple[List[str], int, List[Dict[str, Any]]]:
    df = pd.read_excel(file_path)
    columns = df.columns.tolist()
    row_count = len(df)
    preview = df.head(5).to_dict(orient='records')
    return columns, row_count, preview

def generate_code(query: str, file_path: str = None) -> Tuple[str, str]:
    if file_path:
        df = pd.read_excel(file_path)
    else:
        df = pd.DataFrame()
    
    code = f"""import pandas as pd
import pandasai as pai
from pandasai_openai import OpenAI

df = pd.read_excel('{file_path}')
llm = OpenAI(api_token=os.getenv('PANDASAI_API_KEY', ''), api_base='{DEFAULT_API_BASE}')
llm.model = '{DEFAULT_MODEL}'
pai.config.set({{"llm": llm}})

response = pai.chat("{query}", df)

if response.type == 'dataframe':
    result_dict = response.value.to_dict(orient='records')
    columns = response.value.columns.tolist()
else:
    result_dict = df.to_dict(orient='records')
    columns = df.columns.tolist()
"""
    return code, "python"

def execute_code(code: str, code_type: str, file_path: str = None) -> Tuple[List[Dict[str, Any]], List[str]]:
    try:
        if file_path:
            df = pd.read_excel(file_path)
        else:
            df = pd.DataFrame()
        
        if len(df) == 0:
            return [], []
        
        query = ""
        if file_path:
            for line in code.split('\n'):
                if 'pai.chat("' in line:
                    query = line.split('pai.chat("')[1].split('", df')[0]
                    break
        
        if not query:
            return df.to_dict(orient='records'), df.columns.tolist()
        
        api_key = os.getenv('PANDASAI_API_KEY', '')
        if not api_key and not default_llm:
            print("Warning: PANDASAI_API_KEY not set, returning raw data")
            return df.to_dict(orient='records'), df.columns.tolist()
        
        llm = configure_llm(api_key)
        if not llm:
            print("Warning: LLM configuration failed, returning raw data")
            return df.to_dict(orient='records'), df.columns.tolist()
        
        response = pai.chat(query, df)
        
        if response.type == 'error':
            print(f"Error: {response.value}")
            return df.to_dict(orient='records'), df.columns.tolist()
        elif response.type == 'dataframe':
            result_dict = response.value.to_dict(orient='records')
            columns = response.value.columns.tolist()
        elif response.type == 'chart':
            result_dict = [{"结果": "图表已生成"}]
            columns = ["结果"]
        elif response.type == 'string':
            result_dict = [{"结果": response.value}]
            columns = ["结果"]
        elif response.type == 'number':
            result_dict = [{"结果": response.value}]
            columns = ["结果"]
        else:
            result_dict = df.to_dict(orient='records')
            columns = df.columns.tolist()
        
        return result_dict, columns
        
    except AuthenticationError:
        print("AuthenticationError: API Key 无效")
        if file_path:
            try:
                df = pd.read_excel(file_path)
                return df.to_dict(orient='records'), df.columns.tolist()
            except:
                return [], []
        return [], []
    except Exception as e:
        print(f"Error in execute_code: {str(e)}")
        if file_path:
            try:
                df = pd.read_excel(file_path)
                return df.to_dict(orient='records'), df.columns.tolist()
            except:
                return [], []
        return [], []