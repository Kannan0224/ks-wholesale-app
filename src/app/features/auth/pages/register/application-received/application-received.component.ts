import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { RegisterService } from '../../../services/register.service';

@Component({
  selector: 'app-application-received',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './application-received.component.html',
  styleUrl: './application-received.component.scss'
})
export class ApplicationReceivedComponent {
  constructor(
    public registerService: RegisterService,
    private router: Router
  ) {}

  exploreCatalog(): void {
    this.router.navigate(['/home']);
  }
}
