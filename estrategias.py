import pandas as pd

def filtro_graham(dados):
    """
    Filosofia: "Margem de Segurança". Comprar empresas razoáveis
    a preços muito baixos (barganhas).
    - P/L e P/VP baixos
    - Produto P/L * P/VP < 22.5 (regra de ouro dele)
    - Baixa dívida e boa liquidez
    """
    filtro = (
        (dados['P/L'] > 0) & (dados['P/L'] < 15) &
        (dados['P/VP'] > 0) & (dados['P/VP'] < 1.5) &
        ((dados['P/L'] * dados['P/VP']) < 22.5) &
        (dados['Dív.Brut/ Patrim.'] < 1.0) & # Dívida menor que Patrimônio
        (dados['Liq. Corr.'] > 1.5) &
        (dados['Liq.2meses'] > 500000)
    )
    return dados[filtro].copy()

def filtro_greenblatt(dados):
    """
    Filosofia: "Magic Formula". Comprar empresas BOAS a preços BARATOS.
    - BOAS = Alto Retorno sobre Capital (ROIC ou ROE)
    - BARATAS = Alto "Earnings Yield" (EBIT/EV), que é o inverso de EV/EBIT.
    Vamos usar EV/EBITDA como proxy.
    """
    filtro = (
        (dados['ROIC'] > 15) &              # Empresa BOA (ROIC > 15%)
        (dados['EV/EBITDA'] > 0) & (dados['EV/EBITDA'] < 10) & # Empresa BARATA
        (dados['Liq.2meses'] > 500000)
    )
    return dados[filtro].copy()

def filtro_buffett_munger(dados):
    """
    Filosofia: "Comprar empresas maravilhosas a preços justos".
    O foco é na QUALIDADE (lucratividade alta e constante, baixa dívida).
    O preço não precisa ser uma barganha, mas sim "justo".
    """
    filtro = (
        (dados['ROE'] > 15) &               # Rentabilidade alta e constante
        (dados['ROIC'] > 12) &              # ROIC alto
        (dados['Mrg. Líq.'] > 10) &         # Margens altas
        (dados['Dív.Brut/ Patrim.'] < 0.8) & # Baixo endividamento
        (dados['Cresc. Rec.5a'] > 5) &      # Crescimento consistente
        (dados['P/L'] > 0) & (dados['P/L'] < 25) & # Preço "justo" (não muito caro)
        (dados['Liq.2meses'] > 1000000)      # Apenas empresas maiores
    )
    return dados[filtro].copy()

def filtro_peter_lynch(dados):
    """
    Filosofia: "GARP" (Growth at a Reasonable Price).
    Procurar empresas com alto crescimento, mas que não estejam
    excessivamente caras. A métrica chave é o PEG Ratio.
    - PEG = (P/L) / (Crescimento)
    - Um PEG < 1 é considerado excelente.
    """
    # Cria a coluna PEG Ratio antes de filtrar
    # (P/L) / (Cresc. Rec.5a em %)
    # Evita divisão por zero
    dados['PEG'] = dados.apply(
        lambda row: row['P/L'] / row['Cresc. Rec.5a'] if row['Cresc. Rec.5a'] > 0 and row['P/L'] > 0 else 999,
        axis=1
    )
    
    filtro = (
        (dados['Cresc. Rec.5a'] > 10) &     # Alto crescimento
        (dados['PEG'] > 0) & (dados['PEG'] < 1.0) & # Preço justo pelo crescimento
        (dados['Dív.Brut/ Patrim.'] < 1.0) &
        (dados['Liq.2meses'] > 500000)
    )
    return dados[filtro].copy()

def filtro_philip_fisher(dados):
    """
    Filosofia: "Foco no Crescimento". Comprar empresas com
    potencial de crescimento extraordinário (growth investing), 
    mesmo que pareçam caras no P/L. O foco é na receita e margens.
    (Muito qualitativo, esta é uma aproximação difícil).
    """
    filtro = (
        (dados['Cresc. Rec.5a'] > 15) &     # Crescimento de receita muito alto
        (dados['Mrg. Líq.'] > 10) &         # Margens boas (sinal de diferencial)
        (dados['P/L'] > 0) &                # Apenas empresas com lucro
        (dados['Liq.2meses'] > 500000)
    )
    return dados[filtro].copy()