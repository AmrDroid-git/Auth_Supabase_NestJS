import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { UserProfile } from '../../../../core/services/profile.service';

@Component({
  selector: 'app-name-history-modal',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="modal-backdrop" (click)="closed.emit()">
      <div class="history-modal-card" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div>
            <h3>Name History</h3>
            <p class="modal-sub">Previous names used on this account</p>
          </div>
          <button type="button" class="toast-close" (click)="closed.emit()" aria-label="Close">
            ×
          </button>
        </div>

        <div class="current-pill-row">
          <span class="active-dot"></span>
          <span>Current name:</span>
          <strong>{{ profile().name }} {{ profile().surname }}</strong>
        </div>

        @if (profile().nameHistory.length > 0) {
          <div class="table-scroll">
            <table class="history-table">
              <thead>
                <tr>
                  <th>Previous Name</th>
                  <th>Reason</th>
                  <th>Changed On</th>
                </tr>
              </thead>
              <tbody>
                @for (item of profile().nameHistory; track item.id) {
                  <tr>
                    <td class="old-name-cell">{{ item.oldName }} {{ item.oldSurname }}</td>
                    <td class="reason-cell">{{ item.reason || '—' }}</td>
                    <td class="date-cell">{{ item.changedAt | date: 'medium' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <div class="empty-history">
            <p>No previous names recorded yet.</p>
            <span>When you change your name, old names appear here with the change date.</span>
          </div>
        }

        <div class="modal-actions">
          <button type="button" class="mantine-btn-outline" (click)="closed.emit()">Close</button>
          <button type="button" class="mantine-btn" (click)="editRequested.emit()">
            Edit Name
          </button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .history-modal-card {
      background: #ffffff;
      width: 100%;
      max-width: 560px;
      max-height: 85vh;
      border-radius: 10px;
      padding: 22px 24px;
      box-shadow: 0 20px 45px rgba(0, 0, 0, 0.28);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .modal-sub {
      font-size: 12px;
      color: #868e96;
      margin-top: 2px;
    }

    .current-pill-row {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #e7f5ff;
      color: #1971c2;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 13px;
    }

    .active-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #228be6;
      flex-shrink: 0;
    }

    .table-scroll {
      overflow-y: auto;
      border: 1px solid #dee2e6;
      border-radius: 8px;
    }

    .history-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }

    .history-table th {
      background: #f8f9fa;
      color: #495057;
      font-weight: 700;
      text-align: left;
      padding: 10px 12px;
      border-bottom: 1px solid #dee2e6;
    }

    .history-table td {
      padding: 10px 12px;
      border-bottom: 1px solid #f1f3f5;
      color: #212529;
    }

    .history-table tr:last-child td {
      border-bottom: none;
    }

    .old-name-cell {
      font-weight: 600;
    }

    .reason-cell {
      color: #495057;
    }

    .date-cell {
      color: #868e96;
      white-space: nowrap;
      font-size: 12px;
    }

    .empty-history {
      background: #f8f9fa;
      border: 1px dashed #ced4da;
      border-radius: 8px;
      padding: 24px 16px;
      text-align: center;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .empty-history p {
      font-size: 14px;
      font-weight: 600;
      color: #495057;
    }

    .empty-history span {
      font-size: 12px;
      color: #868e96;
    }
  `,
})
export class NameHistoryModalComponent {
  profile = input.required<UserProfile>();
  closed = output<void>();
  editRequested = output<void>();
}
