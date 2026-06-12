from ollama import Client
from typing import Dict

# Configuração OLLAMA
client = Client(host='http://localhost:11434')

def gerar_prompt_analise(acao: Dict) -> str:
    fundamentos = acao["Fundamentos"]
    detalhes = acao["Detalhes"]
    
    dados_empresa = detalhes.get('dados_empresa', {})
    empresa = dados_empresa.get('Empresa', 'Não informada')
    setor = dados_empresa.get('Setor', 'Não informado')
    subsetor = dados_empresa.get('Subsetor', 'Não informado')
    data_balanco = dados_empresa.get('Data_Ultimo_Balanco', 'Não informada')

    pl = fundamentos.get('P/L', 0)
    pvp = fundamentos.get('P/VP', 0)
    ev_ebitda = fundamentos.get('EV/EBITDA', 0)
    
    roe = fundamentos.get('ROE', 0)
    roic = fundamentos.get('ROIC', 0)
    marg_liquida = fundamentos.get('Mrg. Líq.', 0)
    
    div_patrim = fundamentos.get('Dív.Brut/ Patrim.', 0)
    liq_corr = fundamentos.get('Liq. Corr.', 0)
    cresc_rec = fundamentos.get('Cresc. Rec.5a', 0)
    
    return f"""
Analise a ação {acao['Papel']} - {empresa} considerando os seguintes fundamentos:

**Informações Básicas:**
- Setor: {setor}
- Subsetor: {subsetor}
- Cotação: R${fundamentos.get('Cotação', 0):.2f}
- Último Balanço: {data_balanco}

**Métricas Fundamentais:**
1. Valuation:
   - P/L: {pl:.2f}
   - P/VP: {pvp:.2f}
   - EV/EBITDA: {ev_ebitda:.2f}

2. Rentabilidade:
   - ROE: {roe:.2f}%
   - ROIC: {roic:.2f}%
   - Margem Líquida: {marg_liquida:.2f}%

3. Saúde Financeira:
   - Dívida Bruta/Patrimônio: {div_patrim:.2f}x
   - Liquidez Corrente: {liq_corr:.2f}

4. Crescimento:
   - Crescimento Receita (5 anos): {cresc_rec:.2f}%

**Solicito uma análise detalhada contendo:**
1. Pontos fortes e oportunidades
2. Riscos e pontos fracos
3. Comparação com o setor
4. Recomendação (Compra/Neutra/Venda) com justificativa
"""

def analisar_com_ollama(prompt: str) -> str:
    try:
        response = client.generate(
            model='llama3:latest',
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