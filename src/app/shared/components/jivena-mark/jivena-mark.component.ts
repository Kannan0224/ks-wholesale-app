import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-jivena-mark',
  standalone: true,
  template: `
    <svg
      [attr.width]="size"
      [attr.height]="size"
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-hidden="true"
      class="jivena-mark-svg">
      <rect width="120" height="120" rx="28" fill="#1A6DF4" />
      <path
        d="M72 28V70C72 83.2548 61.2548 94 48 94C38.5 94 31 88.5 28 80"
        stroke="#FFFFFF"
        stroke-width="13"
        stroke-linecap="round" />
      <path d="M72 28C82 28 92 22 94 14C84 14 75 19 72 28Z" fill="#34D399" />
    </svg>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        line-height: 0;
      }
      .jivena-mark-svg {
        display: block;
      }
    `,
  ],
})
export class JivenaMarkComponent {
  @Input() size = 36;
}
