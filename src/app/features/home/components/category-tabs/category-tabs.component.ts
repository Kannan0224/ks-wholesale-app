import { Component, EventEmitter, Input, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../../../core/services/data.service';
import { Category } from '../../../../core/models/product.model';

@Component({
  selector: 'app-category-tabs',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './category-tabs.component.html',
  styleUrl: './category-tabs.component.scss',
})
export class CategoryTabsComponent implements OnInit {
  @Input() selected = 'All Items';
  @Output() categorySelect = new EventEmitter<string>();

  categories = signal<Category[]>([{ id: 'all', slug: 'all', label: 'All Items', sortOrder: 0 }]);

  constructor(private dataService: DataService) {}

  ngOnInit(): void {
    this.dataService.getCategories().subscribe({
      next: (items) => {
        this.categories.set([{ id: 'all', slug: 'all', label: 'All Items', sortOrder: 0 }, ...items]);
      },
    });
  }

  select(label: string): void {
    this.selected = label;
    this.categorySelect.emit(label);
  }
}
