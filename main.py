import pandas as pd
import json
import time
import os
from typing import List, Dict

# Nossas importações locais!
from scraper import buscar_lista_fundamentus, buscar_detalhes_acao
from analyzer import gerar_prompt_analise, analisar_com_ollama
from interface import selecionar_e_aplicar_filtro
from utils import limpar_texto

# Configuração Pandas
pd.set_option('display.max_rows', None)
pd.set_option('display.max_columns', None)


def pipeline():
    modo = input("Digite '1' para buscar ações específicas ou '2' para seguir filtro fundamentalista: ").strip()

    resultado_final = []
    analises = []
    pasta_analises = "analises_txt"
    os.makedirs(pasta_analises, exist_ok=True)
    
    acoes_filtradas = pd.DataFrame()
    lista_papeis_processar = []

    if modo == "1":
        tickers_input = input("Digite os tickers separados por vírgula (ex: PETR4,VALE3,ITUB4): ").upper().replace(" ", "").split(",")
        print("Buscando lista de ações da Fundamentus...")
        dados_completos = buscar_lista_fundamentus()
        
        acoes_filtradas = dados_completos[dados_completos['Papel'].isin(tickers_input)].copy()
        lista_papeis_processar = acoes_filtradas['Papel'].tolist()
        
        for ticker in tickers_input:
            if ticker not in lista_papeis_processar:
                print(f"Atenção: Ticker {ticker} não encontrado na lista do Fundamentus.")

    elif modo == "2":
        print("Buscando lista de ações...")
        dados_completos = buscar_lista_fundamentus()
        print(f"Total de ações encontradas: {len(dados_completos)}")

        # Chama a função do módulo de interface
        acoes_filtradas = selecionar_e_aplicar_filtro(dados_completos)
        
        if acoes_filtradas.empty:
            print("Nenhuma ação passou no filtro selecionado.")
        else:
            print(f"Total que passaram no filtro: {len(acoes_filtradas)}")
            colunas_relevantes = ['Papel', 'Cotação', 'P/L', 'P/VP', 'ROE', 'Cresc. Rec.5a']
            print(acoes_filtradas[colunas_relevantes].to_string(index=False))
            lista_papeis_processar = acoes_filtradas['Papel'].tolist()

    else:
        print("Modo inválido.")
        return

    # --- Loop de Processamento Unificado ---
    for papel in lista_papeis_processar:
        print(f"\nProcessando {papel}...")
        # Chama a função do módulo scraper
        detalhes = buscar_detalhes_acao(papel)

        if detalhes:
            fundamentos_acao = acoes_filtradas[acoes_filtradas['Papel'] == papel].to_dict(orient='records')[0]
            
            acao = {
                "Papel": papel,
                "Fundamentos": fundamentos_acao,
                "Detalhes": detalhes
            }
            resultado_final.append(acao)

            print("Gerando análise com gpt-oss:20b")
            # Chama as funções do módulo analyzer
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

    # --- AJUSTE DE INDENTAÇÃO FEITO AQUI ---
    # Estas linhas agora estão DENTRO da função pipeline
    with open("acoes_filtradas_completas.json", "w", encoding="utf-8") as f:
        json.dump(resultado_final, f, ensure_ascii=False, indent=2)

    with open("analises_ollama.json", "w", encoding="utf-8") as f:
        json.dump(analises, f, ensure_ascii=False, indent=2)

    print("\nProcesso concluído!")
    print("- Dados brutos salvos em 'acoes_filtradas_completas.json'")
    print("- Análises salvas em 'analises_ollama.json'")
    print(f"- Análises TXT salvas na pasta '{pasta_analises}'")

# Ponto de entrada do script
if __name__ == "__main__":
    pipeline()