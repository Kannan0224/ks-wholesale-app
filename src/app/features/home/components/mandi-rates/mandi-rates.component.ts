import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-mandi-rates',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './mandi-rates.component.html',
  styleUrl: './mandi-rates.component.scss'
})
export class MandiRatesComponent {
  market = 'Madurai Mandi';
  indexName = 'Rice Staples Index';
  change = '-1.4% Wholesale';
  direction: 'down' | 'up' = 'down';
  recommended = 'Toor Dal & Sunflower Oil';
}
