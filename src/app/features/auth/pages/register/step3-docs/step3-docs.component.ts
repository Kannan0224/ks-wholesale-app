import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { RegisterService } from '../../../services/register.service';

@Component({
  selector: 'app-step3-docs',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './step3-docs.component.html',
  styleUrl: './step3-docs.component.scss'
})
export class Step3DocsComponent {
  isSubmitting: boolean = false;

  constructor(
    public registerService: RegisterService,
    private router: Router
  ) {}

  onBack(): void {
    this.router.navigate(['/auth/register/step2']);
  }

  onSubmit(): void {
    this.isSubmitting = true;
    setTimeout(() => {
      this.isSubmitting = false;
      this.router.navigate(['/auth/register/application-received']);
    }, 600);
  }
}
