import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

export type ErrorIllustrationVariant = 'offline' | '403' | '404' | '429' | '5xx';

@Component({
  selector: 'app-error-illustration',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="illo-wrap" aria-hidden="true">
      <!-- Offline: Two-tone Wi-Fi slash -->
      <svg *ngIf="variant === 'offline'" viewBox="0 0 132 108" width="132" height="108" fill="none">
        <circle cx="66" cy="54" r="46" fill="#EFF6FF" />
        <path d="M36 46C52.5 31 79.5 31 96 46" stroke="#93C5FD" stroke-width="5" stroke-linecap="round" />
        <path d="M46 58C57 48 75 48 86 58" stroke="#1A6DF4" stroke-width="5" stroke-linecap="round" />
        <circle cx="66" cy="72" r="5" fill="#1A6DF4" />
        <path d="M36 80L96 28" stroke="#DC2626" stroke-width="5" stroke-linecap="round" />
        <circle cx="101" cy="77" r="10" fill="#10B981" fill-opacity="0.18" />
        <circle cx="101" cy="77" r="4" fill="#10B981" />
      </svg>

      <!-- 403 Forbidden: Shield + Padlock -->
      <svg *ngIf="variant === '403'" viewBox="0 0 132 108" width="132" height="108" fill="none">
        <circle cx="66" cy="54" r="46" fill="#EEF2FF" />
        <path
          d="M66 20L93 31V51C93 68.5 81 81 66 87C51 81 39 68.5 39 51V31L66 20Z"
          fill="#FFFFFF"
          stroke="#4338CA"
          stroke-width="3.5"
          stroke-linejoin="round" />
        <rect x="55" y="49" width="22" height="17" rx="4" fill="#1A6DF4" />
        <path d="M59 49V44C59 40 62 37 66 37C70 37 73 40 73 44V49" stroke="#1A6DF4" stroke-width="3.5" />
        <circle cx="66" cy="57.5" r="2.5" fill="#FFFFFF" />
      </svg>

      <!-- 404 Not Found: Document + Search Magnifier -->
      <svg *ngIf="variant === '404'" viewBox="0 0 132 108" width="132" height="108" fill="none">
        <circle cx="66" cy="54" r="46" fill="#EFF6FF" />
        <rect x="38" y="32" width="56" height="44" rx="10" fill="#FFFFFF" stroke="#1A6DF4" stroke-width="3.5" />
        <path d="M48 47H72M48 58H64" stroke="#93C5FD" stroke-width="4" stroke-linecap="round" />
        <circle cx="86" cy="68" r="14" fill="#FFFFFF" stroke="#1A6DF4" stroke-width="3.5" />
        <path d="M96 78L106 88" stroke="#1A6DF4" stroke-width="4.5" stroke-linecap="round" />
        <path d="M82 64L90 72M90 64L82 72" stroke="#10B981" stroke-width="3" stroke-linecap="round" />
      </svg>

      <!-- 429 Too Many Requests: Stopwatch Cooldown -->
      <svg *ngIf="variant === '429'" viewBox="0 0 132 108" width="132" height="108" fill="none">
        <circle cx="66" cy="54" r="46" fill="#FFF7ED" />
        <circle cx="66" cy="58" r="27" fill="#FFFFFF" stroke="#EA580C" stroke-width="3.5" />
        <path d="M58 24H74M66 24V31" stroke="#EA580C" stroke-width="3.5" stroke-linecap="round" />
        <path d="M66 44V58L76 64" stroke="#1A6DF4" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>

      <!-- 5xx Server / Timeout: Dual Server Stack + Alert -->
      <svg *ngIf="variant === '5xx'" viewBox="0 0 132 108" width="132" height="108" fill="none">
        <circle cx="66" cy="54" r="46" fill="#FEF2F2" />
        <rect x="38" y="28" width="56" height="22" rx="7" fill="#FFFFFF" stroke="#1E293B" stroke-width="3" />
        <rect x="38" y="56" width="56" height="22" rx="7" fill="#FFFFFF" stroke="#1E293B" stroke-width="3" />
        <circle cx="49" cy="39" r="3" fill="#10B981" />
        <circle cx="49" cy="67" r="3" fill="#DC2626" />
        <path d="M60 39H82M60 67H76" stroke="#CBD5E1" stroke-width="3.5" stroke-linecap="round" />
        <circle cx="95" cy="77" r="13" fill="#1A6DF4" />
        <path d="M95 71V78M95 82.5V83" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" />
      </svg>
    </div>
  `,
  styles: [
    `
      .illo-wrap {
        width: 132px;
        height: 108px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
    `,
  ],
})
export class ErrorIllustrationComponent {
  @Input({ required: true }) variant!: ErrorIllustrationVariant;
}
