# /utils.py
import pandas as pd
from typing import List, Dict

def convert_numeric_columns(df):
    numeric_cols = [
        'P/L', 'P/VP', 'ROE', 'Div.Yield', 'Mrg Ebit', 'Mrg. Líq.', 
        'ROIC', 'Liq.2meses', 'Dív.Brut/ Patrim.', 'Cresc. Rec.5a',
        'Liq. Corr.', 'EV/EBITDA'
    ]
    
    for col in numeric_cols:
        if col in df.columns:
            df[col] = df[col].astype(str).str.replace('%', '', regex=False)
            df[col] = df[col].str.replace('.', '', regex=False)
            df[col] = df[col].str.replace(',', '.', regex=False)
            df[col] = pd.to_numeric(df[col], errors='coerce')
    return df

def limpar_texto(texto):
    substituicoes = {
        '\u202f': ' ',  # espaço fino
        '\u2011': '-',  # hífen não separável
    }
    for chave, valor in substituicoes.items():
        texto = texto.replace(chave, valor)
    return texto