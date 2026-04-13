<?php

namespace Database\Seeders;

use App\Models\Exercise;
use App\Models\Plan;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Admin por defecto
        User::create([
            'first_name' => 'Admin',
            'last_name'  => 'FitZone',
            'email'      => 'admin@fitzone.com',
            'phone'      => '3001234567',
            'password'   => Hash::make('Admin2024!'),
            'role'       => 'admin',
        ]);

        // Planes
        $plans = [
            ['name' => 'Plan Básico',   'price' => 29, 'description' => 'Acceso básico al gimnasio.',   'features' => ['Acceso al gimnasio', 'Área de cardio', 'Vestuarios']],
            ['name' => 'Plan Premium',  'price' => 49, 'description' => 'Plan más popular con clases.', 'features' => ['Todo del Plan Básico', 'Clases grupales', 'Entrenador personal (2 sesiones)', 'Área de pesas']],
            ['name' => 'Plan Elite',    'price' => 79, 'description' => 'Experiencia premium total.',   'features' => ['Todo del Plan Premium', 'Entrenador ilimitado', 'Nutricionista', 'Acceso 24/7']],
        ];

        foreach ($plans as $plan) {
            Plan::create($plan);
        }

        // Productos
        $products = [
            ['name' => 'Proteína Whey Premium', 'price' => 45.99, 'stock' => 50, 'category' => 'supplements', 'description' => 'Proteína de suero de alta calidad, 25g por porción.'],
            ['name' => 'Creatina Monohidrato',  'price' => 29.99, 'stock' => 35, 'category' => 'supplements', 'description' => 'Aumenta fuerza y rendimiento, 300g.'],
            ['name' => 'BCAA 2:1:1',            'price' => 34.99, 'stock' => 40, 'category' => 'supplements', 'description' => 'Aminoácidos esenciales para recuperación.'],
            ['name' => 'Guantes de Entrenamiento','price' => 19.99,'stock' => 20,'category' => 'accessories', 'description' => 'Protección y agarre superior.'],
            ['name' => 'Cinturón Lumbar',        'price' => 49.99, 'stock' => 15, 'category' => 'accessories', 'description' => 'Soporte para levantamiento pesado.'],
            ['name' => 'Set Mancuernas Ajustables','price' => 199.99,'stock' => 10,'category' => 'equipment', 'description' => '5-25kg, ahorra espacio.'],
            ['name' => 'Colchoneta Yoga Premium','price' => 34.99, 'stock' => 25, 'category' => 'equipment',  'description' => 'Antideslizante, 6mm grosor.'],
            ['name' => 'Bandas de Resistencia',  'price' => 24.99, 'stock' => 30, 'category' => 'equipment',  'description' => 'Set de 5 niveles de resistencia.'],
        ];

        foreach ($products as $product) {
            Product::create($product);
        }

        // Ejercicios
        $exercises = [
            ['name' => 'Sentadillas',    'level' => 'beginner',     'muscle_group' => 'Piernas',       'sets_reps' => '3 series x 12 reps', 'description' => 'Ejercicio fundamental para piernas y glúteos.'],
            ['name' => 'Plancha',        'level' => 'beginner',     'muscle_group' => 'Core',          'sets_reps' => '3 series x 30 seg',  'description' => 'Ejercicio isométrico para fortalecer el core.'],
            ['name' => 'Zancadas',       'level' => 'beginner',     'muscle_group' => 'Piernas',       'sets_reps' => '3 series x 10 reps/lado', 'description' => 'Trabaja piernas de forma unilateral.'],
            ['name' => 'Peso Muerto',    'level' => 'intermediate', 'muscle_group' => 'Espalda/Piernas','sets_reps' => '4 series x 8 reps', 'description' => 'Ejercicio compuesto para cadena posterior.'],
            ['name' => 'Press de Banca', 'level' => 'intermediate', 'muscle_group' => 'Pecho',         'sets_reps' => '4 series x 10 reps', 'description' => 'Ejercicio clásico para pecho y tríceps.'],
            ['name' => 'Burpees',        'level' => 'intermediate', 'muscle_group' => 'Cuerpo Completo','sets_reps' => '3 series x 15 reps','description' => 'Ejercicio de cuerpo completo para cardio.'],
            ['name' => 'Pistol Squat',   'level' => 'advanced',     'muscle_group' => 'Piernas',       'sets_reps' => '3 series x 6 reps/lado', 'description' => 'Sentadilla a una pierna, requiere equilibrio.'],
            ['name' => 'Muscle Up',      'level' => 'advanced',     'muscle_group' => 'Espalda/Pecho', 'sets_reps' => '4 series x 5 reps', 'description' => 'Movimiento explosivo en barra o anillas.'],
        ];

        foreach ($exercises as $exercise) {
            Exercise::create($exercise);
        }
    }
}
