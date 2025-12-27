"""
Calculateur de Zakat Rétroactif - Méthode Déductive
Application Flask pour simuler et calculer la dette de Zakat cumulée.

Modèle Mathématique:
- B_n = K_n + E_n (Base imposable)
- Z_n = B_n × τ (Zakat due)
- K_{n+1} = B_n - Z_n (Capital reporté)
- Dette_totale = Σ Z_n
"""

from flask import Flask, render_template, request, jsonify
from dataclasses import dataclass, field
from typing import List, Dict, Optional, Union
from decimal import Decimal, ROUND_HALF_UP
import json

app = Flask(__name__)

# ============================================================================
# CONSTANTES ET CONFIGURATION
# ============================================================================

# Taux de Zakat
ZAKAT_RATE_LUNAR = Decimal('0.025')  # 2.5% pour année lunaire (354 jours)
ZAKAT_RATE_SOLAR = Decimal('0.025') * Decimal('365') / Decimal('354')  # ~2.577% ajusté

# Valeurs par défaut selon la spécification
DEFAULT_TARGET_CAPITAL = Decimal('927400.0')
DEFAULT_START_YEAR = 2000
DEFAULT_END_YEAR = 2024
DEFAULT_SAVINGS_PERIODS = [
    {"start": 2000, "end": 2009, "monthly_amount": 2000},
    {"start": 2010, "end": 2019, "monthly_amount": 3500},
    {"start": 2020, "end": 2024, "monthly_amount": "AUTO"}
]


# ============================================================================
# CLASSES DE DONNÉES
# ============================================================================

@dataclass
class SavingsPeriod:
    """Représente une période d'épargne avec un montant mensuel."""
    start: int
    end: int
    monthly_amount: Union[Decimal, str]  # Peut être "AUTO" ou un montant
    
    def is_auto(self) -> bool:
        return self.monthly_amount == "AUTO"
    
    def get_years_count(self) -> int:
        return self.end - self.start + 1
    
    def get_annual_savings(self) -> Decimal:
        """Retourne l'épargne annuelle (mensuel × 12)."""
        if self.is_auto():
            raise ValueError("Cannot get annual savings for AUTO period")
        return Decimal(str(self.monthly_amount)) * 12


@dataclass
class YearlyRecord:
    """Enregistrement détaillé pour une année donnée."""
    year: int
    monthly_savings: Decimal
    annual_flux: Decimal      # E_n
    capital_before: Decimal   # B_n
    zakat_due: Decimal        # Z_n
    net_balance: Decimal      # K_{n+1}


@dataclass 
class SimulationResult:
    """Résultat complet de la simulation."""
    total_debt: Decimal
    net_capital: Decimal
    erosion_ratio: Decimal
    yearly_records: List[YearlyRecord]
    effective_rate: Decimal
    rate_mode: str
    solved_monthly_amount: Optional[Decimal] = None


# ============================================================================
# MOTEUR DE CALCUL
# ============================================================================

class ZakatCalculator:
    """
    Moteur de calcul de la Zakat rétroactive.
    Implémente l'algorithme de récurrence déductive.
    """
    
    def __init__(
        self,
        target_capital: Decimal,
        start_year: int,
        end_year: int,
        rate_mode: str = 'LUNAR'
    ):
        self.target_capital = target_capital
        self.start_year = start_year
        self.end_year = end_year
        self.rate_mode = rate_mode.upper()
        self.tau = ZAKAT_RATE_SOLAR if self.rate_mode == 'SOLAR' else ZAKAT_RATE_LUNAR
        
    def calculate_residual_savings(
        self, 
        periods: List[SavingsPeriod]
    ) -> Decimal:
        """
        Calcule l'épargne mensuelle nécessaire pour la période AUTO
        afin que le total corresponde au capital cible.
        
        Solve: Trouver monthly_auto tel que Σ E_n = target_capital
        """
        # Calculer la somme des épargnes pour les périodes non-AUTO
        fixed_total = Decimal('0')
        auto_period = None
        
        for period in periods:
            if period.is_auto():
                auto_period = period
            else:
                years = period.get_years_count()
                annual = period.get_annual_savings()
                fixed_total += annual * years
        
        if auto_period is None:
            # Pas de période AUTO, vérifier la cohérence
            return Decimal('0')
        
        # Calculer le montant restant à répartir
        remaining = self.target_capital - fixed_total
        auto_years = auto_period.get_years_count()
        auto_months = auto_years * 12
        
        if auto_months <= 0:
            return Decimal('0')
            
        monthly_auto = remaining / auto_months
        return monthly_auto
    
    def build_savings_schedule(
        self, 
        periods: List[SavingsPeriod],
        solved_monthly: Optional[Decimal] = None
    ) -> Dict[int, Decimal]:
        """
        Construit le calendrier d'épargne mensuelle par année.
        """
        schedule = {}
        
        for period in periods:
            monthly = solved_monthly if period.is_auto() else Decimal(str(period.monthly_amount))
            for year in range(period.start, period.end + 1):
                if self.start_year <= year <= self.end_year:
                    schedule[year] = monthly
        
        return schedule
    
    def run_simulation(
        self, 
        periods: List[SavingsPeriod]
    ) -> SimulationResult:
        """
        Exécute la simulation complète avec l'algorithme de récurrence.
        
        Algorithme:
        1. Pour chaque année n:
           - B_n = K_n + E_n (base imposable)
           - Z_n = B_n × τ (zakat due)
           - K_{n+1} = B_n - Z_n (capital reporté)
        2. Dette_totale = Σ Z_n
        """
        # Résoudre l'épargne AUTO si nécessaire
        has_auto = any(p.is_auto() for p in periods)
        solved_monthly = None
        
        if has_auto:
            solved_monthly = self.calculate_residual_savings(periods)
        
        # Construire le calendrier
        schedule = self.build_savings_schedule(periods, solved_monthly)
        
        # Initialisation
        K_n = Decimal('0')  # Capital initial (K_0 = 0)
        total_debt = Decimal('0')
        yearly_records = []
        
        # Boucle de récurrence
        for year in range(self.start_year, self.end_year + 1):
            # Épargne mensuelle et flux annuel
            monthly = schedule.get(year, Decimal('0'))
            E_n = monthly * 12  # Flux annuel
            
            # Base imposable
            B_n = K_n + E_n
            
            # Zakat due
            Z_n = B_n * self.tau
            
            # Capital reporté pour l'année suivante
            K_next = B_n - Z_n
            
            # Sécurité: éviter les valeurs négatives
            K_next = max(K_next, Decimal('0'))
            
            # Enregistrement
            record = YearlyRecord(
                year=year,
                monthly_savings=monthly,
                annual_flux=E_n,
                capital_before=B_n,
                zakat_due=Z_n,
                net_balance=K_next
            )
            yearly_records.append(record)
            
            # Cumul de la dette
            total_debt += Z_n
            
            # Reporter le capital
            K_n = K_next
        
        # Capital net restant
        net_capital = self.target_capital - total_debt
        
        # Ratio d'effritement
        erosion_ratio = (total_debt / self.target_capital * 100) if self.target_capital > 0 else Decimal('0')
        
        return SimulationResult(
            total_debt=total_debt,
            net_capital=net_capital,
            erosion_ratio=erosion_ratio,
            yearly_records=yearly_records,
            effective_rate=self.tau * 100,  # En pourcentage
            rate_mode=self.rate_mode,
            solved_monthly_amount=solved_monthly
        )


# ============================================================================
# UTILITAIRES
# ============================================================================

def decimal_to_float(obj):
    """Convertit les Decimal en float pour la sérialisation JSON."""
    if isinstance(obj, Decimal):
        return float(obj.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))
    raise TypeError(f"Object of type {type(obj)} is not JSON serializable")


def serialize_result(result: SimulationResult) -> dict:
    """Sérialise le résultat de simulation pour l'API JSON."""
    return {
        'total_debt': float(result.total_debt.quantize(Decimal('0.01'))),
        'net_capital': float(result.net_capital.quantize(Decimal('0.01'))),
        'erosion_ratio': float(result.erosion_ratio.quantize(Decimal('0.01'))),
        'effective_rate': float(result.effective_rate.quantize(Decimal('0.001'))),
        'rate_mode': result.rate_mode,
        'solved_monthly_amount': float(result.solved_monthly_amount.quantize(Decimal('0.01'))) if result.solved_monthly_amount else None,
        'yearly_records': [
            {
                'year': r.year,
                'monthly_savings': float(r.monthly_savings.quantize(Decimal('0.01'))),
                'annual_flux': float(r.annual_flux.quantize(Decimal('0.01'))),
                'capital_before': float(r.capital_before.quantize(Decimal('0.01'))),
                'zakat_due': float(r.zakat_due.quantize(Decimal('0.01'))),
                'net_balance': float(r.net_balance.quantize(Decimal('0.01')))
            }
            for r in result.yearly_records
        ],
        # Données pour le graphique
        'chart_data': {
            'years': [r.year for r in result.yearly_records],
            'cumulative_gross': get_cumulative_gross(result.yearly_records),
            'cumulative_net': get_cumulative_net(result.yearly_records),
            'cumulative_debt': get_cumulative_debt(result.yearly_records)
        }
    }


def get_cumulative_gross(records: List[YearlyRecord]) -> List[float]:
    """Calcule le cumul brut (argent sur compte sans déduction)."""
    cumul = Decimal('0')
    result = []
    for r in records:
        cumul += r.annual_flux
        result.append(float(cumul.quantize(Decimal('0.01'))))
    return result


def get_cumulative_net(records: List[YearlyRecord]) -> List[float]:
    """Calcule le cumul net théorique (avec déductions Zakat)."""
    return [float(r.net_balance.quantize(Decimal('0.01'))) for r in records]


def get_cumulative_debt(records: List[YearlyRecord]) -> List[float]:
    """Calcule le cumul de la dette Zakat."""
    cumul = Decimal('0')
    result = []
    for r in records:
        cumul += r.zakat_due
        result.append(float(cumul.quantize(Decimal('0.01'))))
    return result


# ============================================================================
# ROUTES FLASK
# ============================================================================

@app.route('/')
def index():
    """Page principale avec le dashboard."""
    return render_template('index.html')


@app.route('/api/calculate', methods=['POST'])
def calculate():
    """
    API de calcul de la Zakat.
    
    Attend un JSON avec:
    - target_capital: float
    - start_year: int
    - end_year: int
    - rate_mode: 'LUNAR' ou 'SOLAR'
    - savings_periods: Liste de {start, end, monthly_amount}
    """
    try:
        data = request.get_json()
        
        # Extraction des paramètres
        target_capital = Decimal(str(data.get('target_capital', DEFAULT_TARGET_CAPITAL)))
        start_year = int(data.get('start_year', DEFAULT_START_YEAR))
        end_year = int(data.get('end_year', DEFAULT_END_YEAR))
        rate_mode = data.get('rate_mode', 'LUNAR')
        
        # Construction des périodes d'épargne
        periods_data = data.get('savings_periods', DEFAULT_SAVINGS_PERIODS)
        periods = []
        for p in periods_data:
            monthly = p['monthly_amount']
            if monthly != "AUTO":
                monthly = Decimal(str(monthly))
            periods.append(SavingsPeriod(
                start=int(p['start']),
                end=int(p['end']),
                monthly_amount=monthly
            ))
        
        # Exécution du calcul
        calculator = ZakatCalculator(
            target_capital=target_capital,
            start_year=start_year,
            end_year=end_year,
            rate_mode=rate_mode
        )
        
        result = calculator.run_simulation(periods)
        
        return jsonify({
            'success': True,
            'data': serialize_result(result)
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400


@app.route('/api/defaults', methods=['GET'])
def get_defaults():
    """Retourne les valeurs par défaut pour initialiser l'interface."""
    return jsonify({
        'target_capital': float(DEFAULT_TARGET_CAPITAL),
        'start_year': DEFAULT_START_YEAR,
        'end_year': DEFAULT_END_YEAR,
        'rate_mode': 'LUNAR',
        'savings_periods': DEFAULT_SAVINGS_PERIODS,
        'rates': {
            'lunar': float(ZAKAT_RATE_LUNAR * 100),
            'solar': float(ZAKAT_RATE_SOLAR * 100)
        }
    })


# ============================================================================
# POINT D'ENTRÉE
# ============================================================================

if __name__ == '__main__':
    app.run(debug=True, port=5000)
