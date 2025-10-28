import { email } from '@devvai/devv-code-backend';
import { Vaccination } from '@/store/vaccinations-store';
import { Horse } from '@/store/horses-store';
import { UserProfile } from '@/store/users-store';

export interface VaccinationEmailData {
  vaccination: Vaccination;
  horse: Horse;
  recipientEmail: string;
  recipientName: string;
  daysUntilDue: number;
}

export class NotificationService {
  private static fromEmail = 'notifications@equinejournal.com';

  /**
   * Send email notification for upcoming vaccination
   */
  static async sendUpcomingVaccinationEmail(data: VaccinationEmailData): Promise<void> {
    const { vaccination, horse, recipientEmail, recipientName, daysUntilDue } = data;
    
    const subject = `Vaccinationspåminnelse: ${horse.name} - ${vaccination.vaccine_name}`;
    
    const html = this.generateUpcomingVaccinationHTML(
      recipientName,
      horse,
      vaccination,
      daysUntilDue
    );

    try {
      await email.sendEmail({
        from: this.fromEmail,
        to: [recipientEmail],
        subject,
        html,
        tags: [
          { name: 'type', value: 'vaccination_reminder' },
          { name: 'horse_id', value: horse._id },
          { name: 'days_until', value: daysUntilDue.toString() }
        ]
      });
    } catch (error) {
      console.error('Failed to send vaccination reminder email:', error);
      throw error;
    }
  }

  /**
   * Send email notification for overdue vaccination
   */
  static async sendOverdueVaccinationEmail(data: Omit<VaccinationEmailData, 'daysUntilDue'>): Promise<void> {
    const { vaccination, horse, recipientEmail, recipientName } = data;
    
    const subject = `⚠️ Försenad vaccination: ${horse.name} - ${vaccination.vaccine_name}`;
    
    const html = this.generateOverdueVaccinationHTML(
      recipientName,
      horse,
      vaccination
    );

    try {
      await email.sendEmail({
        from: this.fromEmail,
        to: [recipientEmail],
        subject,
        html,
        tags: [
          { name: 'type', value: 'vaccination_overdue' },
          { name: 'horse_id', value: horse._id }
        ]
      });
    } catch (error) {
      console.error('Failed to send overdue vaccination email:', error);
      throw error;
    }
  }

  /**
   * Batch send notifications to all users about their upcoming/overdue vaccinations
   */
  static async sendVaccinationBatchNotifications(
    users: UserProfile[],
    vaccinations: Vaccination[],
    horses: Horse[]
  ): Promise<{ sent: number; failed: number }> {
    let sent = 0;
    let failed = 0;

    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + 14); // 14 days ahead

    for (const user of users) {
      // Get user's vaccinations
      const userVaccinations = vaccinations.filter(v => v._uid === user._uid);
      
      for (const vaccination of userVaccinations) {
        const horse = horses.find(h => h._id === vaccination.horse_id);
        if (!horse) continue;

        const nextDate = new Date(vaccination.next_date);
        const daysUntil = Math.ceil((nextDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        try {
          // Send overdue notification
          if (daysUntil < 0) {
            await this.sendOverdueVaccinationEmail({
              vaccination,
              horse,
              recipientEmail: user.email,
              recipientName: user.name
            });
            sent++;
          }
          // Send upcoming notification (1-14 days)
          else if (daysUntil >= 0 && daysUntil <= 14) {
            await this.sendUpcomingVaccinationEmail({
              vaccination,
              horse,
              recipientEmail: user.email,
              recipientName: user.name,
              daysUntilDue: daysUntil
            });
            sent++;
          }
        } catch (error) {
          console.error(`Failed to send notification to ${user.email}:`, error);
          failed++;
        }
      }
    }

    return { sent, failed };
  }

  /**
   * Generate HTML for upcoming vaccination email
   */
  private static generateUpcomingVaccinationHTML(
    recipientName: string,
    horse: Horse,
    vaccination: Vaccination,
    daysUntilDue: number
  ): string {
    const nextDate = new Date(vaccination.next_date).toLocaleDateString('sv-SE', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    return `
      <!DOCTYPE html>
      <html lang="sv">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #1a1a1a; background-color: #f7f5f2; margin: 0; padding: 0;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f7f5f2; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #2d5016 0%, #3d6b1f 100%); padding: 40px 30px; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 600;">Hästjournal</h1>
                    <p style="color: #e8f5e1; margin: 10px 0 0; font-size: 16px;">Vaccinationspåminnelse</p>
                  </td>
                </tr>
                
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="margin: 0 0 20px; font-size: 16px;">Hej ${recipientName},</p>
                    
                    <div style="background-color: #fef9e7; border-left: 4px solid #f39c12; padding: 20px; margin: 20px 0; border-radius: 4px;">
                      <p style="margin: 0; font-size: 16px; color: #7d6608;">
                        <strong>Påminnelse:</strong> ${horse.name} har en vaccination som ska göras om <strong>${daysUntilDue} dag${daysUntilDue !== 1 ? 'ar' : ''}</strong>.
                      </p>
                    </div>
                    
                    <table width="100%" style="margin: 30px 0; border-collapse: collapse;">
                      <tr style="background-color: #f7f5f2;">
                        <td style="padding: 12px; border: 1px solid #e0ddd8; font-weight: 600; width: 40%;">Häst</td>
                        <td style="padding: 12px; border: 1px solid #e0ddd8;">${horse.name}</td>
                      </tr>
                      <tr>
                        <td style="padding: 12px; border: 1px solid #e0ddd8; font-weight: 600;">Vaccin</td>
                        <td style="padding: 12px; border: 1px solid #e0ddd8;">${vaccination.vaccine_name}</td>
                      </tr>
                      <tr style="background-color: #f7f5f2;">
                        <td style="padding: 12px; border: 1px solid #e0ddd8; font-weight: 600;">Förfallodatum</td>
                        <td style="padding: 12px; border: 1px solid #e0ddd8;">${nextDate}</td>
                      </tr>
                      <tr>
                        <td style="padding: 12px; border: 1px solid #e0ddd8; font-weight: 600;">Veterinär</td>
                        <td style="padding: 12px; border: 1px solid #e0ddd8;">${vaccination.veterinarian}</td>
                      </tr>
                      ${vaccination.notes ? `
                      <tr style="background-color: #f7f5f2;">
                        <td style="padding: 12px; border: 1px solid #e0ddd8; font-weight: 600;">Anteckningar</td>
                        <td style="padding: 12px; border: 1px solid #e0ddd8;">${vaccination.notes}</td>
                      </tr>
                      ` : ''}
                    </table>
                    
                    <p style="margin: 30px 0 10px; font-size: 16px;">Boka gärna tid med din veterinär om du inte redan gjort det.</p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                      <a href="${process.env.VITE_APP_URL || 'https://yourapp.com'}/vaccinations" 
                         style="display: inline-block; background-color: #2d5016; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                        Visa alla vaccinationer
                      </a>
                    </div>
                  </td>
                </tr>
                
                <!-- Footer -->
                <tr>
                  <td style="background-color: #f7f5f2; padding: 30px; text-align: center; border-top: 1px solid #e0ddd8;">
                    <p style="margin: 0 0 10px; font-size: 14px; color: #6b6b6b;">Detta är en automatisk påminnelse från Hästjournal</p>
                    <p style="margin: 0; font-size: 12px; color: #999999;">
                      Du får detta eftersom du har aktiverat vaccinationspåminnelser för dina hästar.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  /**
   * Generate HTML for overdue vaccination email
   */
  private static generateOverdueVaccinationHTML(
    recipientName: string,
    horse: Horse,
    vaccination: Vaccination
  ): string {
    const nextDate = new Date(vaccination.next_date).toLocaleDateString('sv-SE', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const daysOverdue = Math.abs(
      Math.ceil((new Date().getTime() - new Date(vaccination.next_date).getTime()) / (1000 * 60 * 60 * 24))
    );

    return `
      <!DOCTYPE html>
      <html lang="sv">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #1a1a1a; background-color: #f7f5f2; margin: 0; padding: 0;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f7f5f2; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #8b2c0b 0%, #c0392b 100%); padding: 40px 30px; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 600;">⚠️ Hästjournal</h1>
                    <p style="color: #ffe5e5; margin: 10px 0 0; font-size: 16px;">Varning för försenad vaccination</p>
                  </td>
                </tr>
                
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="margin: 0 0 20px; font-size: 16px;">Hej ${recipientName},</p>
                    
                    <div style="background-color: #fef0f0; border-left: 4px solid #e74c3c; padding: 20px; margin: 20px 0; border-radius: 4px;">
                      <p style="margin: 0; font-size: 16px; color: #8b2c0b;">
                        <strong>⚠️ Åtgärd krävs:</strong> ${horse.name}s vaccination är <strong>${daysOverdue} dag${daysOverdue !== 1 ? 'ar' : ''} försenad</strong>.
                      </p>
                    </div>
                    
                    <table width="100%" style="margin: 30px 0; border-collapse: collapse;">
                      <tr style="background-color: #f7f5f2;">
                        <td style="padding: 12px; border: 1px solid #e0ddd8; font-weight: 600; width: 40%;">Häst</td>
                        <td style="padding: 12px; border: 1px solid #e0ddd8;">${horse.name}</td>
                      </tr>
                      <tr>
                        <td style="padding: 12px; border: 1px solid #e0ddd8; font-weight: 600;">Vaccin</td>
                        <td style="padding: 12px; border: 1px solid #e0ddd8;">${vaccination.vaccine_name}</td>
                      </tr>
                      <tr style="background-color: #f7f5f2;">
                        <td style="padding: 12px; border: 1px solid #e0ddd8; font-weight: 600;">Skulle utföras</td>
                        <td style="padding: 12px; border: 1px solid #e0ddd8;">${nextDate}</td>
                      </tr>
                      <tr>
                        <td style="padding: 12px; border: 1px solid #e0ddd8; font-weight: 600;">Veterinär</td>
                        <td style="padding: 12px; border: 1px solid #e0ddd8;">${vaccination.veterinarian}</td>
                      </tr>
                      ${vaccination.notes ? `
                      <tr style="background-color: #f7f5f2;">
                        <td style="padding: 12px; border: 1px solid #e0ddd8; font-weight: 600;">Anteckningar</td>
                        <td style="padding: 12px; border: 1px solid #e0ddd8;">${vaccination.notes}</td>
                      </tr>
                      ` : ''}
                    </table>
                    
                    <p style="margin: 30px 0 10px; font-size: 16px; color: #c0392b; font-weight: 600;">
                      Kontakta omedelbart din veterinär för att boka denna vaccination.
                    </p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                      <a href="${process.env.VITE_APP_URL || 'https://yourapp.com'}/vaccinations" 
                         style="display: inline-block; background-color: #c0392b; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                        Visa vaccinationsdetaljer
                      </a>
                    </div>
                  </td>
                </tr>
                
                <!-- Footer -->
                <tr>
                  <td style="background-color: #f7f5f2; padding: 30px; text-align: center; border-top: 1px solid #e0ddd8;">
                    <p style="margin: 0 0 10px; font-size: 14px; color: #6b6b6b;">Detta är en automatisk varning från Hästjournal</p>
                    <p style="margin: 0; font-size: 12px; color: #999999;">
                      Du får detta eftersom du har aktiverat vaccinationspåminnelser för dina hästar.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }
}
