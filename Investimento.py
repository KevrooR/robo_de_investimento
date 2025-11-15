import pandas as pd
import requests
from bs4 import BeautifulSoup
import json
import time
from io import StringIO
from typing import List, Dict
from ollama import Client
import os


# Configuração Pandas
pd.set_option('display.max_rows', None)
pd.set_option('display.max_columns', None)

# Configuração OLLAMA
client = Client(host='http://localhost:11434')

def convert_numeric_columns(df):
    numeric_cols = ['P/L', 'P/VP', 'ROE', 'Div.Yield', 'Mrg Ebit', 
                   'Liq.2meses', 'Dív.Brut/ Patrim.', 'Cresc. Rec.5a']
    
    for col in numeric_cols:
        if col in df.columns:
            df[col] = df[col].astype(str).str.replace('.', '', regex=False)
            df[col] = df[col].str.replace(',', '.', regex=False)
            df[col] = pd.to_numeric(df[col], errors='coerce')
    return df

def buscar_lista_fundamentus():
    url = "https://www.fundamentus.com.br/resultado.php"
    headers = {'User-Agent': 'Mozilla/5.0'}
    response = requests.get(url, headers=headers)
    soup = BeautifulSoup(response.text, 'html.parser')
    tabela = pd.read_html(StringIO(str(soup.find('table'))), decimal=',', thousands='.')[0]
    tabela = convert_numeric_columns(tabela)
    return tabela

def filtrar_acoes(dados):
    dados_filtrados = dados.head(1)
    colunas_relevantes = ['Papel', 'Cotação', 'P/L', 'P/VP', 'ROE', 'Div.Yield']
    print("\n=== AÇÕES ===")
    print(dados_filtrados[colunas_relevantes].to_string(index=False))
    return dados_filtrados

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

def gerar_prompt_analise(acao: Dict) -> str:
    fundamentos = acao["Fundamentos"]
    detalhes = acao["Detalhes"]
    
    dados_empresa = detalhes.get('dados_empresa', {})
    empresa = dados_empresa.get('Empresa', 'Não informada')
    setor = dados_empresa.get('Setor', 'Não informado')
    subsetor = dados_empresa.get('Subsetor', 'Não informado')
    data_balanco = dados_empresa.get('Data_Ultimo_Balanco', 'Não informada')
    
    marg_liquida = fundamentos.get("Mrg. Líq.", "0%").replace("%","") if isinstance(fundamentos.get("Mrg. Líq."), str) else "0"
    roic = fundamentos.get("ROIC", "0%").replace("%","") if isinstance(fundamentos.get("ROIC"), str) else "0"
    roe = fundamentos.get("ROE", "0%").replace("%","") if isinstance(fundamentos.get("ROE"), str) else "0"
    
    return f"""
Analise a ação {acao['Papel']} - {empresa} considerando os seguintes fundamentos:

**Informações Básicas:**
- Setor: {setor}
- Subsetor: {subsetor}
- Cotação: R${fundamentos.get('Cotação', 0):.2f}
- Último Balanço: {data_balanco}

**Métricas Fundamentais:**
1. Valuation:
   - P/L: {fundamentos.get('P/L', 'N/A')}
   - P/VP: {fundamentos.get('P/VP', 'N/A')}
   - EV/EBITDA: {fundamentos.get('EV/EBITDA', 'N/A')}

2. Rentabilidade:
   - ROE: {roe}%
   - ROIC: {roic}%
   - Margem Líquida: {marg_liquida}%

3. Saúde Financeira:
   - Dívida Bruta/Patrimônio: {fundamentos.get('Dív.Brut/ Patrim.', 'N/A')}x
   - Liquidez Corrente: {fundamentos.get('Liq. Corr.', 'N/A')}

4. Crescimento:
   - Crescimento Receita (5 anos): {fundamentos.get('Cresc. Rec.5a', 'N/A')}%

**Solicito uma análise detalhada contendo:**
1. Pontos fortes e oportunidades
2. Riscos e pontos fracos
3. Comparação com o setor
4. Recomendação (Compra/Neutra/Venda) com justificativa
"""

def limpar_texto(texto):
    substituicoes = {
        '\u202f': ' ',  # espaço fino
        '\u2011': '-',  # hífen não separável
        # Pode adicionar outras substituições se quiser
    }
    for chave, valor in substituicoes.items():
        texto = texto.replace(chave, valor)
    return texto

def analisar_com_ollama(prompt: str) -> str:
    try:
        response = client.generate(
            model='gpt-oss:20b',
            prompt=prompt,
            options={
                'temperature': 0.7,
                'max_tokens': 1000
            }
        )
        return response['response']
    except Exception as e:
        print(f"Erro na análise OLLAMA: {str(e)}")
        return "Análise não disponível no momento"

def pipeline():
    modo = input("Digite '1' para buscar ações específicas ou '2' para seguir filtro fundamentalista: ").strip()

    resultado_final = []
    analises = []
    pasta_analises = "analises_txt"
    os.makedirs(pasta_analises, exist_ok=True)

    if modo == "1":
        tickers = input("Digite os tickers separados por vírgula (ex: PETR4,VALE3,ITUB4): ").upper().replace(" ", "").split(",")
        for papel in tickers:
            print(f"\nProcessando {papel}...")
            detalhes = buscar_detalhes_acao(papel)

            if detalhes:
                fundamentos_fake = {"Cotação": 0.0}  # placeholder caso não venha da lista
                acao = {
                    "Papel": papel,
                    "Fundamentos": fundamentos_fake,
                    "Detalhes": detalhes
                }
                resultado_final.append(acao)

                print("Gerando análise com gpt-oss:20b")
                prompt = gerar_prompt_analise(acao)
                analise = analisar_com_ollama(prompt)

                analises.append({
                    "Papel": papel,
                    "Analise": analise
                })

                print(f"Análise para {papel} concluída!")
                print("-" * 50)

                caminho_arquivo = os.path.join(pasta_analises, f"{papel}_analise.txt")
                with open(caminho_arquivo, "w", encoding="utf-8") as f:
                    f.write(limpar_texto(analise))

                time.sleep(5)

    elif modo == "2":
        print("Buscando lista de ações...")
        dados = buscar_lista_fundamentus()
        print(f"Total de ações encontradas: {len(dados)}")

        print("Aplicando filtros fundamentalistas...")
        acoes_filtradas = filtrar_acoes(dados)
        print(f"Total que passaram no filtro: {len(acoes_filtradas)}")

        for papel in acoes_filtradas['Papel']:
            print(f"\nProcessando {papel}...")
            detalhes = buscar_detalhes_acao(papel)

            if detalhes:
                acao = {
                    "Papel": papel,
                    "Fundamentos": acoes_filtradas[acoes_filtradas['Papel'] == papel].to_dict(orient='records')[0],
                    "Detalhes": detalhes
                }
                resultado_final.append(acao)

                print("Gerando análise com gpt-oss:20b")
                prompt = gerar_prompt_analise(acao)
                analise = analisar_com_ollama(prompt)

                analises.append({
                    "Papel": papel,
                    "Analise": analise
                })

                print(f"Análise para {papel} concluída!")
                print("-" * 50)

                caminho_arquivo = os.path.join(pasta_analises, f"{papel}_analise.txt")
                with open(caminho_arquivo, "w", encoding="utf-8") as f:
                    f.write(limpar_texto(analise))

                time.sleep(5)

    # Salva dados e análises
    with open("acoes_filtradas_completas.json", "w", encoding="utf-8") as f:
        json.dump(resultado_final, f, ensure_ascii=False, indent=2)

    with open("analises_ollama.json", "w", encoding="utf-8") as f:
        json.dump(analises, f, ensure_ascii=False, indent=2)

    print("\nProcesso concluído!")
    print("- Dados brutos salvos em 'acoes_filtradas_completas.json'")
    print("- Análises salvas em 'analises_ollama.json'")
    print(f"- Análises TXT salvas na pasta '{pasta_analises}'")

if __name__ == "__main__":
    pipeline()
