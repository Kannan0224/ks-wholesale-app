import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { RegisterService } from '../../../services/register.service';

@Component({
  selector: 'app-step2-store',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './step2-store.component.html',
  styleUrl: './step2-store.component.scss'
})
export class Step2StoreComponent {
  categories = [
    { label: 'Kirana & Provision', icon: 'pi-shop' },
    { label: 'Supermarket', icon: 'pi-shopping-cart' },
    { label: 'Bakery & Tea', icon: 'pi-coffee' },
    { label: 'Other Retail', icon: 'pi-building' }
  ] as const;

  districts = [
    'Dindigul', 'Madurai', 'Tiruppur', 'Coimbatore', 'Erode', 'Salem', 'Tiruchirappalli', 'Theni', 'Karur'
  ];

  constructor(
    public registerService: RegisterService,
    private router: Router
  ) {}

  selectCategory(cat: 'Kirana & Provision' | 'Supermarket' | 'Bakery & Tea' | 'Other Retail'): void {
    this.registerService.updateDraft({ storeCategory: cat });
  }

  onBack(): void {
    this.router.navigate(['/auth/register/step1']);
  }

  onContinue(): void {
    this.router.navigate(['/auth/register/step3']);
  }
}
