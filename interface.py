# /interface.py
import pandas as pd

# Importa TODAS as funções de filtro do outro arquivo
from estrategias import (
    filtro_graham, 
    filtro_greenblatt, 
    filtro_buffett_munger, 
    filtro_peter_lynch, 
    filtro_philip_fisher
)

def selecionar_e_aplicar_filtro(dados_completos):
    print("\n--- Selecione a Estratégia de Filtro ---")
    print("1: Benjamin Graham (Value Clássico)")
    print("2: Joel Greenblatt (Magic Formula Simplificada)")
    print("3: Buffett / Munger (Qualidade acima de tudo)")
    print("4: Peter Lynch (GARP - Crescimento a um Preço Justo)")
    print("5: Philip Fisher (Foco no Crescimento)")
    
    escolha = input("Digite o número da estratégia (1-5): ").strip()
    
    dados_filtrados = dados_completos.fillna({
        'P/L': 0, 'P/VP': 0, 'ROE': 0, 'ROIC': 0, 'Liq.2meses': 0,
        'Dív.Brut/ Patrim.': 999,
        'Cresc. Rec.5a': 0, 'EV/EBITDA': 999, 'Mrg. Líq.': -999
    })

    if escolha == '1':
        print("\nAplicando Filtro: Benjamin Graham...")
        return filtro_graham(dados_filtrados)
    elif escolha == '2':
        print("\nAplicando Filtro: Joel Greenblatt...")
        return filtro_greenblatt(dados_filtrados)
    elif escolha == '3':
        print("\nAplicando Filtro: Buffett / Munger...")
        return filtro_buffett_munger(dados_filtrados)
    elif escolha == '4':
        print("\nAplicando Filtro: Peter Lynch...")
        return filtro_peter_lynch(dados_filtrados)
    elif escolha == '5':
        print("\nAplicando Filtro: Philip Fisher...")
        return filtro_philip_fisher(dados_filtrados)
    else:
        print("Escolha inválida. Nenhuma ação foi filtrada.")
        return pd.DataFrame()