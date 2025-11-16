import pandas as pd
import requests
from bs4 import BeautifulSoup
from io import StringIO
from typing import Dict

# Importa nossa função auxiliar!
from utils import convert_numeric_columns

def buscar_lista_fundamentus():
    url = "https://www.fundamentus.com.br/resultado.php"
    headers = {'User-Agent': 'Mozilla/5.0'}
    response = requests.get(url, headers=headers)
    soup = BeautifulSoup(response.text, 'html.parser')
    tabela = pd.read_html(StringIO(str(soup.find('table'))), decimal=',', thousands='.')[0]
    tabela = convert_numeric_columns(tabela)
    return tabela

def buscar_detalhes_acao(ticker):
    url = f"https://www.fundamentus.com.br/detalhes.php?papel={ticker}"
    headers = {'User-Agent': 'Mozilla/5.0'}
    try:
        response = requests.get(url, headers=headers)
        response.raise_for_status()
        soup = BeautifulSoup(response.text, 'html.parser')
        
        dados_empresa = {
            'Empresa': soup.find('span', class_='txt').text.strip() if soup.find('span', class_='txt') else 'Não informado',
            'Setor': 'Não informado',
            'Subsetor': 'Não informado',
            'Data_Ultimo_Balanco': 'Não informado'
        }
        
        for tr in soup.find_all('tr'):
            tds = tr.find_all('td')
            if len(tds) >= 2:
                if 'Setor' in tds[0].text:
                    dados_empresa['Setor'] = tds[1].text.strip()
                elif 'Subsetor' in tds[0].text:
                    dados_empresa['Subsetor'] = tds[1].text.strip()
                elif 'Último balanço' in tds[0].text:
                    dados_empresa['Data_Ultimo_Balanco'] = tds[1].text.strip()
        
        tabelas = pd.read_html(StringIO(response.text), decimal=',', thousands='.')
        detalhes = {f"Tabela_{i+1}": tabela.to_dict(orient='records') for i, tabela in enumerate(tabelas)}
        
        return {
            'dados_empresa': dados_empresa,
            'tabelas': detalhes
        }
    except Exception as e:
        print(f"Erro ao buscar {ticker}: {str(e)}")
        return None