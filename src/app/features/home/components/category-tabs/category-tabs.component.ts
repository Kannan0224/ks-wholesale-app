import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface CategoryItem {
  id: string;
  label: string;
  icon?: string;
}

@Component({
  selector: 'app-category-tabs',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './category-tabs.component.html',
  styleUrl: './category-tabs.component.scss'
})
export class CategoryTabsComponent {
  @Input() selected: string = 'All Items';
  @Output() categorySelect = new EventEmitter<string>();

  categories: CategoryItem[] = [
    { id: 'all', label: 'All Items' },
    { id: 'rice-grains', label: 'Rice & Grains', icon: 'pi-sun' },
    { id: 'edible-oils', label: 'Edible Oils', icon: 'pi-filter' },
    { id: 'pulses-dals', label: 'Dals & Pulses', icon: 'pi-box' },
    { id: 'spices', label: 'Spices & Masala', icon: 'pi-sparkles' },
    { id: 'packaged-foods', label: 'Packaged Foods', icon: 'pi-gift' },
    { id: 'household', label: 'Household & Cleaning', icon: 'pi-home' }
  ];

  select(label: string): void {
    this.selected = label;
    this.categorySelect.emit(label);
  }
}
