import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { RegisterService } from '../../../services/register.service';

@Component({
  selector: 'app-step1-owner',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './step1-owner.component.html',
  styleUrl: './step1-owner.component.scss'
})
export class Step1OwnerComponent {
  roles = ['Store Owner', 'Managing Partner', 'Store Manager'] as const;

  constructor(
    public registerService: RegisterService,
    private router: Router
  ) {}

  selectRole(role: 'Store Owner' | 'Managing Partner' | 'Store Manager'): void {
    this.registerService.updateDraft({ roleInStore: role });
  }

  selectLanguage(lang: 'en' | 'ta'): void {
    this.registerService.updateDraft({ languagePreference: lang });
  }

  onContinue(): void {
    this.router.navigate(['/auth/register/step2']);
  }
}
